/**
 * @file Entrypoint for automated release notes PR creation and GitHub Release publishing.
 *
 * Triggered by `.github/workflows/publish.yml` on every push to `main` or `release-*`
 * (excluding `release-*-rc`). Operates in two modes:
 *   1. If `HEAD` is a newly merged release PR (untagged), publishes the `vX.Y.Z` tag and GitHub Release.
 *   2. Otherwise, plans and opens/updates the branch's release notes PR (`chore/release-notes--<branch>`).
 */

import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { determineBumpType, extractReleasedIdentifiers, filterUnreleasedCommits } from './commits.mjs';
import {
  getAllVersionTags,
  getCommitAddingFile,
  getReachableVersionTags,
  getUnreleasedRawCommits,
  readReleaseNotesDirectory,
  runGit,
  tagExists,
  updatePackageVersions,
} from './git.mjs';
import { createGitHubRelease, createOrUpdateReleasePr, getReleaseByTag } from './github-api.mjs';
import { buildChangelog, formatReleaseNotes } from './markdown.mjs';
import { compareSemVer, computeNextVersion, parseSemVer } from './semver.mjs';

const RELEASE_NOTES_DIR = 'release-notes';
const RELEASE_PR_LABELS = ['Type: chore', 'Type: Docs'];

/**
 * Builds the deterministic bot branch name used for a target branch's release notes PR.
 *
 * Intentionally uses the `chore/release-notes--` prefix rather than `release-*` so
 * pushing to it never matches `release-*` deployment or Release Please workflows.
 * Any character outside `[a-zA-Z0-9._-]` (such as `/` in branch names) is replaced with `-`.
 *
 * @example
 * getReleaseBranchName('main')          // => 'chore/release-notes--main'
 * getReleaseBranchName('release-4.0.1') // => 'chore/release-notes--release-4.0.1'
 *
 * @param {string} targetBranch - Target branch name (for example, `'main'` or `'release-4.0.1'`).
 * @returns {string} Sanitised PR head branch name.
 */
export const getReleaseBranchName = (targetBranch) => `chore/release-notes--${targetBranch.replace(/[^a-zA-Z0-9._-]/g, '-')}`;

/**
 * Finds all `release-notes/vX.Y.Z.md` files currently on the branch whose `vX.Y.Z`
 * git tag does not exist yet, paired with the original commit SHA that introduced each file.
 *
 * Checking the `release-notes/` directory rather than only `HEAD` ensures:
 * 1. Both squash-merged and merge-committed release PRs are detected reliably.
 * 2. If a multi-commit push or GitHub Actions concurrency cancellation skips a
 *    release merge run, the next push automatically recovers and tags the release
 *    at its original commit SHA before planning subsequent releases.
 * 3. Already-tagged hotfix back-merges (`v4.0.1` already tagged) and Release Please
 *    PRs (no `release-notes/vX.Y.Z.md` file) are safely ignored.
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} [ref='HEAD'] - Git ref to search backwards from.
 * @returns {Array<{ version: string, commitHash: string }>} Unpublished releases sorted in ascending SemVer order.
 */
export const findUnpublishedReleases = (cwd, ref = 'HEAD') => {
  const entries = readReleaseNotesDirectory(cwd, RELEASE_NOTES_DIR);
  const unpublished = [];

  for (const entry of entries) {
    if (tagExists(cwd, `v${entry.version}`)) {
      continue;
    }

    const commitHash = getCommitAddingFile(cwd, `${RELEASE_NOTES_DIR}/${entry.file}`, ref);

    if (commitHash) {
      unpublished.push({
        version: entry.version,
        commitHash,
        parsed: parseSemVer(entry.version),
      });
    }
  }

  return unpublished
    .filter((item) => item.parsed !== null)
    .sort((a, b) => compareSemVer(a.parsed, b.parsed))
    .map(({ version, commitHash }) => ({ version, commitHash }));
};

/**
 * Convenience helper returning the first unpublished release detected on `ref`
 * (or `null` if all `release-notes/v*.md` files on the branch are already tagged).
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} [ref='HEAD'] - Git ref to inspect.
 * @returns {{ version: string, commitHash: string } | null} Earliest untagged release version and commit SHA, or `null`.
 */
export const detectMergedReleaseVersion = (cwd, ref = 'HEAD') => findUnpublishedReleases(cwd, ref)[0] ?? null;

/**
 * Computes the complete release plan for a target branch **without** mutating any
 * files or git refs on disk (pure read/plan step, also used directly by `--dry-run`).
 *
 * Pipeline steps:
 * 1. Reads all repo `v*` tags and tags reachable from `HEAD`.
 * 2. Loads all existing `release-notes/v*.md` files and `CHANGELOG.md` to extract already-released PR numbers and descriptions.
 * 3. Fetches commits not reachable from any `v*` tag (`git log HEAD --not --tags=v*`) and filters to unique releasable commits (`feat`, `fix`, breaking) plus any `Release-As` override.
 * 4. Returns `null` if no releasable commits and no `Release-As` override are found.
 * 5. Calculates the next SemVer version for `targetBranch`, formats `release-notes/vX.Y.Z.md`, and deterministically regenerates `CHANGELOG.md`.
 *
 * @param {object} options - Planning parameters.
 * @param {string} options.cwd - Repository working directory.
 * @param {string} options.targetBranch - Target branch name (`main` or `release-*`).
 * @param {string} options.repoUrl - Base repository URL used to build Markdown compare, issue, and commit links.
 * @param {string} [options.date] - Release date in `YYYY-MM-DD` format (defaults to today's UTC date).
 * @returns {{
 *   version: string,
 *   previousTag: string | null,
 *   commits: Array<object>,
 *   releaseNoteRelPath: string,
 *   releaseNoteContent: string,
 *   changelogContent: string,
 * } | null} Computed release plan ready to write to disk, or `null` if no release is needed.
 */
export const planReleaseForBranch = ({ cwd, targetBranch, repoUrl, date = new Date().toISOString().slice(0, 10) }) => {
  const allTags = getAllVersionTags(cwd);
  const reachableTags = getReachableVersionTags(cwd, 'HEAD');

  const existingReleaseNotes = readReleaseNotesDirectory(cwd, RELEASE_NOTES_DIR);
  const changelogPath = path.join(cwd, 'CHANGELOG.md');
  const existingChangelog = fs.existsSync(changelogPath) ? fs.readFileSync(changelogPath, 'utf8') : '';

  const releasedIdentifiers = extractReleasedIdentifiers([
    ...existingReleaseNotes.map((entry) => entry.content),
    ...(existingChangelog ? [existingChangelog] : []),
  ]);

  const rawCommits = getUnreleasedRawCommits(cwd, 'HEAD');
  const { commits, releaseAs } = filterUnreleasedCommits(rawCommits, releasedIdentifiers);

  if (commits.length === 0 && !releaseAs) {
    return null;
  }

  const bumpType = determineBumpType(commits);
  const { version, previousTag } = computeNextVersion({
    targetBranch,
    allTags,
    reachableTags,
    bumpType,
    releaseAs,
  });

  const releaseNoteContent = formatReleaseNotes({
    version,
    previousTag,
    date,
    commits,
    repoUrl,
  });

  const mergedEntries = [
    ...existingReleaseNotes.filter((entry) => entry.version !== version),
    { version, file: `v${version}.md`, content: releaseNoteContent },
  ];

  const changelogContent = buildChangelog({
    releaseNotesEntries: mergedEntries,
    existingChangelog,
  });

  return {
    version,
    previousTag,
    commits,
    releaseNoteRelPath: `${RELEASE_NOTES_DIR}/v${version}.md`,
    releaseNoteContent,
    changelogContent,
  };
};

/**
 * Applies a computed release plan to the local working tree on disk.
 *
 * Performs three file operations:
 * 1. Ensures `release-notes/` exists and writes `release-notes/vX.Y.Z.md`.
 * 2. Writes the deterministically regenerated `CHANGELOG.md`.
 * 3. Updates the root version in `package.json` and `package-lock.json`.
 *
 * Returns the exact list of modified relative paths so the caller can stage only
 * those files with `git add`.
 *
 * @param {string} cwd - Repository working directory.
 * @param {NonNullable<ReturnType<typeof planReleaseForBranch>>} plan - Release plan produced by `planReleaseForBranch`.
 * @returns {string[]} Repository-relative paths of all files written or updated.
 */
export const applyReleasePlanToWorkingTree = (cwd, plan) => {
  const releaseNotesDirPath = path.join(cwd, RELEASE_NOTES_DIR);
  fs.mkdirSync(releaseNotesDirPath, { recursive: true });

  const releaseNoteAbsPath = path.join(cwd, plan.releaseNoteRelPath);
  fs.writeFileSync(releaseNoteAbsPath, plan.releaseNoteContent, 'utf8');

  const changelogPath = path.join(cwd, 'CHANGELOG.md');
  fs.writeFileSync(changelogPath, plan.changelogContent, 'utf8');

  const updatedPackageFiles = updatePackageVersions(cwd, plan.version);

  return [plan.releaseNoteRelPath, 'CHANGELOG.md', ...updatedPackageFiles];
};

/**
 * Publishes the `vX.Y.Z` git tag and GitHub Release for a newly merged release PR.
 *
 * Reads the release description from `release-notes/vX.Y.Z.md` (falling back to
 * `'Release vX.Y.Z'` if the file is absent) and checks `getReleaseByTag` first so
 * re-running the workflow on the same commit is safely idempotent. In `--dry-run`
 * mode, logs the detected commit and release body without calling the GitHub API.
 *
 * @param {object} options - Publish parameters.
 * @param {string} options.cwd - Repository working directory.
 * @param {{ version: string, commitHash: string }} options.mergedRelease - Detected release version and merge commit SHA.
 * @param {string} options.owner - Repository owner or organisation.
 * @param {string} options.repo - Repository name.
 * @param {string} options.token - GitHub bearer token with `contents: write`.
 * @param {boolean} options.dryRun - When `true`, prints what would happen without calling GitHub.
 * @returns {Promise<void>} Resolves once the release is created, found to already exist, or previewed.
 */
const publishMergedRelease = async ({ cwd, mergedRelease, owner, repo, token, dryRun }) => {
  const tag = `v${mergedRelease.version}`;
  const notePath = path.join(cwd, RELEASE_NOTES_DIR, `${tag}.md`);
  const releaseBody = fs.existsSync(notePath) ? fs.readFileSync(notePath, 'utf8').trim() : `Release ${tag}`;

  if (dryRun) {
    console.log(`[dry-run] Detected merged release commit ${mergedRelease.commitHash} for ${tag}.`);
    console.log(releaseBody);
    return;
  }

  const existingRelease = await getReleaseByTag({ owner, repo, tag, token });

  if (existingRelease) {
    console.log(`GitHub Release ${tag} already exists (${existingRelease.html_url}).`);
  } else {
    const created = await createGitHubRelease({
      owner,
      repo,
      tag,
      name: tag,
      body: releaseBody,
      targetCommitish: mergedRelease.commitHash,
      token,
    });

    console.log(`Created GitHub Release ${tag}: ${created.html_url}`);
  }

  // Record the tag locally so subsequent planning in the same run sees it immediately
  if (!tagExists(cwd, tag)) {
    runGit(['tag', tag, mergedRelease.commitHash], cwd);
  }
};

/**
 * Creates a fresh commit on `chore/release-notes--<targetBranch>`, force-pushes it
 * to `origin`, and opens or updates the release notes pull request targeting `targetBranch`.
 *
 * Why it always branches fresh from `HEAD` (`git checkout -B <headBranch> HEAD`):
 * if an earlier commit opened a draft `4.0.1` PR and a new `feat` upgrades it to
 * `4.1.0`, starting from `HEAD` guarantees `release-notes/v4.0.1.md` is discarded
 * cleanly and never left behind as a stale file on the PR branch.
 *
 * In `--dry-run` mode, prints the planned PR metadata and Markdown preview without
 * modifying git state or calling the GitHub API.
 *
 * @param {object} options - Pull request workflow parameters.
 * @param {string} options.cwd - Repository working directory.
 * @param {NonNullable<ReturnType<typeof planReleaseForBranch>>} options.plan - Computed release plan.
 * @param {string} options.targetBranch - Target branch (`main` or `release-*`).
 * @param {string} options.owner - Repository owner or organisation.
 * @param {string} options.repo - Repository name.
 * @param {string} options.token - GitHub bearer token with `contents: write` and `pull-requests: write`.
 * @param {boolean} options.dryRun - When `true`, prints the preview without modifying git or calling GitHub.
 * @returns {Promise<void>} Resolves once the PR is created, updated, skipped (no diff), or previewed.
 */
const openOrUpdateReleasePr = async ({ cwd, plan, targetBranch, owner, repo, token, dryRun }) => {
  const headBranch = getReleaseBranchName(targetBranch);
  const prTitle = `chore(${targetBranch}): release ${plan.version}`;
  const prBody = [
    `🤖 Automated release notes PR for **${targetBranch}** (\`v${plan.version}\`).`,
    '',
    `Merging this PR will publish tag \`v${plan.version}\` and create the corresponding GitHub Release.`,
    '',
    '---',
    '',
    plan.releaseNoteContent.trim(),
  ].join('\n');

  if (dryRun) {
    console.log(`[dry-run] Target branch: ${targetBranch}`);
    console.log(`[dry-run] PR branch: ${headBranch}`);
    console.log(`[dry-run] PR title: ${prTitle}`);
    console.log(`[dry-run] Next version: ${plan.version} (previous tag: ${plan.previousTag ?? 'none'})`);
    console.log(`[dry-run] Commits included: ${plan.commits.length}`);
    console.log('\n--- Release Notes Preview ---\n');
    console.log(plan.releaseNoteContent);
    return;
  }

  // Always branch fresh from HEAD so superseded draft versions (e.g. 4.0.2 -> 4.1.0) leave no stale files
  runGit(['config', 'user.name', 'github-actions[bot]'], cwd);
  runGit(['config', 'user.email', '41898282+github-actions[bot]@users.noreply.github.com'], cwd);
  runGit(['checkout', '-B', headBranch, 'HEAD'], cwd);

  const modifiedFiles = applyReleasePlanToWorkingTree(cwd, plan);
  runGit(['add', ...modifiedFiles], cwd);

  const status = runGit(['status', '--porcelain'], cwd);

  if (!status) {
    console.log('No file changes to commit.');
    return;
  }

  runGit(['commit', '-m', prTitle], cwd);
  runGit(['push', '--force', 'origin', `HEAD:refs/heads/${headBranch}`], cwd);

  const { pr, created } = await createOrUpdateReleasePr({
    owner,
    repo,
    headBranch,
    baseBranch: targetBranch,
    title: prTitle,
    body: prBody,
    labels: RELEASE_PR_LABELS,
    token,
  });

  console.log(`${created ? 'Created' : 'Updated'} release PR #${pr.number}: ${pr.html_url}`);
};

/**
 * CLI entrypoint executed by `.github/workflows/publish.yml` (or locally with `--dry-run`).
 *
 * Reads configuration from environment variables (`GITHUB_REPOSITORY`, `GITHUB_SERVER_URL`,
 * `TARGET_BRANCH` / `GITHUB_REF_NAME`, and `RELEASE_TOKEN` / `GITHUB_TOKEN`), then runs
 * in one of two mutually exclusive modes:
 * - **Mode 1 (Publish)**: `HEAD` is an untagged merged release PR -> creates the `vX.Y.Z` tag and GitHub Release.
 * - **Mode 2 (Plan & PR)**: normal push -> computes unreleased commits and opens/updates `chore/release-notes--<targetBranch>`.
 *
 * @returns {Promise<void>} Resolves when release automation completes.
 * @throws {Error} When neither `RELEASE_TOKEN` nor `GITHUB_TOKEN` is set (outside `--dry-run`), or when a git/GitHub API call fails.
 */
const runCli = async () => {
  const dryRun = new Set(process.argv.slice(2)).has('--dry-run');
  const cwd = process.cwd();

  const repository = process.env.GITHUB_REPOSITORY ?? 'UK-Export-Finance/dtfs2';
  const [owner, repo] = repository.split('/');
  const serverUrl = process.env.GITHUB_SERVER_URL ?? 'https://github.com';
  const repoUrl = `${serverUrl}/${repository}`;
  const targetBranch = process.env.TARGET_BRANCH ?? process.env.GITHUB_REF_NAME ?? runGit(['rev-parse', '--abbrev-ref', 'HEAD'], cwd);
  const token = process.env.RELEASE_TOKEN ?? process.env.GITHUB_TOKEN ?? '';

  if (!dryRun && !token) {
    throw new Error('RELEASE_TOKEN or GITHUB_TOKEN is required when not running with --dry-run.');
  }

  // Mode 1: publish any untagged release(s) merged onto this branch (including recovered skipped runs)
  const unpublishedReleases = findUnpublishedReleases(cwd, 'HEAD');

  for (const mergedRelease of unpublishedReleases) {
    await publishMergedRelease({ cwd, mergedRelease, owner, repo, token, dryRun });
  }

  if (dryRun && unpublishedReleases.length > 0) {
    return;
  }

  // Mode 2: check for unreleased commits after all published tags and open/update the branch's release PR
  const plan = planReleaseForBranch({ cwd, targetBranch, repoUrl });

  if (!plan) {
    if (unpublishedReleases.length === 0) {
      console.log(`No unreleased conventional commits found on ${targetBranch}.`);
    }

    return;
  }

  await openOrUpdateReleasePr({ cwd, plan, targetBranch, owner, repo, token, dryRun });
};

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runCli().catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}
