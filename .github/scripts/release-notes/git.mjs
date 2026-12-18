/**
 * @file Git CLI wrappers and file-system helpers for tags, commits, release notes,
 * and root `package.json` / `package-lock.json` version updates.
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { parseSemVer } from './semver.mjs';

/** ASCII Record Separator used to split multi-line commit records unambiguously. */
const RECORD_SEP = '\x1e';

/** ASCII Unit Separator used to split hash, subject, and body fields within a commit record. */
const FIELD_SEP = '\x1f';

/**
 * Executes a `git` CLI command safely via `execFileSync` (no shell interpolation)
 * and returns stdout with trailing whitespace removed.
 *
 * Uses a 50 MB buffer so large repositories with long commit logs or diffs never
 * fail with `ENOBUFS`.
 *
 * @param {string[]} args - Exact argument list passed to the `git` executable (for example, `['tag', '--list', 'v*']`).
 * @param {string} cwd - Absolute or relative path to the git repository root.
 * @returns {string} UTF-8 stdout with trailing newlines/spaces trimmed.
 * @throws {Error} When the `git` command exits with a non-zero status code.
 */
export const runGit = (args, cwd) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    maxBuffer: 50 * 1024 * 1024,
  }).trimEnd();

/**
 * Lists every valid SemVer `v*` git tag across the entire repository, regardless
 * of which branch it belongs to.
 *
 * Used when computing the next version on `main` or maintenance branches so the
 * script knows about tags created on parallel branches (for example, `v4.0.1`
 * created on `release-4.0.1`) and never proposes a duplicate tag.
 *
 * @param {string} cwd - Repository working directory.
 * @returns {string[]} Unsorted array of valid SemVer git tag names (for example, `['v4.0.0', 'v4.0.1']`).
 */
export const getAllVersionTags = (cwd) => {
  const output = runGit(['tag', '--list', 'v*'], cwd);

  if (!output) {
    return [];
  }

  return output
    .split('\n')
    .map((line) => line.trim())
    .filter((tag) => parseSemVer(tag) !== null);
};

/**
 * Lists valid SemVer `v*` git tags that are ancestors of (reachable from) `ref`.
 *
 * Unlike `getAllVersionTags`, this only returns tags present in the current
 * branch's commit history — used to pick the most accurate `previousTag` for the
 * GitHub `compare/vOld...vNew` link and as the base for non-SemVer `release-*` branches.
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} [ref='HEAD'] - Git ref whose ancestry should be inspected.
 * @returns {string[]} Unsorted array of reachable SemVer git tag names.
 */
export const getReachableVersionTags = (cwd, ref = 'HEAD') => {
  const output = runGit(['tag', '--merged', ref, '--list', 'v*'], cwd);

  if (!output) {
    return [];
  }

  return output
    .split('\n')
    .map((line) => line.trim())
    .filter((tag) => parseSemVer(tag) !== null);
};

/**
 * Checks whether a local git tag exists by verifying `refs/tags/<tag>` with
 * `git rev-parse`.
 *
 * Used by `detectMergedReleaseVersion` to distinguish a brand-new merged release
 * PR (tag does not exist yet -> publish GitHub Release) from an already-published
 * hotfix release file being back-merged into `main` (tag already exists -> ignore).
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} tag - Exact tag name to check (for example, `'v4.1.0'`).
 * @returns {boolean} `true` if `refs/tags/<tag>` exists locally, otherwise `false`.
 */
export const tagExists = (cwd, tag) => {
  try {
    execFileSync('git', ['rev-parse', '-q', '--verify', `refs/tags/${tag}`], {
      cwd,
      stdio: 'ignore',
    });

    return true;
  } catch {
    return false;
  }
};

/**
 * Returns commits reachable from `ref` that are NOT reachable from any `v*` tag.
 *
 * Using `git log <ref> --not --tags=v*` automatically excludes every commit
 * already shipped in any tagged release (including hotfix tags from older
 * release branches), so back-merging a tagged hotfix branch into `main` never
 * causes old commits to be re-included.
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} [ref='HEAD'] - Git ref to inspect.
 * @returns {Array<{ hash: string, subject: string, body: string }>} Unreleased raw commit objects.
 */
export const getUnreleasedRawCommits = (cwd, ref = 'HEAD') => {
  const format = `%H${FIELD_SEP}%s${FIELD_SEP}%b${RECORD_SEP}`;
  const output = runGit(['log', ref, '--not', '--tags=v*', `--format=${format}`], cwd);

  if (!output) {
    return [];
  }

  return output
    .split(RECORD_SEP)
    .map((record) => record.trim())
    .filter(Boolean)
    .map((record) => {
      const [hash = '', subject = '', body = ''] = record.split(FIELD_SEP);

      return {
        hash: hash.trim(),
        subject: subject.trim(),
        body: body.trim(),
      };
    })
    .filter((commit) => Boolean(commit.hash));
};

/**
 * Reads the full SHA, subject line, and body of a single git commit without
 * printing any diff output.
 *
 * Uses ASCII control characters (`\x1f`) as delimiters so multi-line bodies
 * containing quotes, colons, or Markdown characters parse cleanly.
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} [ref='HEAD'] - Git ref or commit SHA to inspect.
 * @returns {{ hash: string, subject: string, body: string }} Trimmed commit metadata.
 */
export const getHeadCommitInfo = (cwd, ref = 'HEAD') => {
  const format = `%H${FIELD_SEP}%s${FIELD_SEP}%b`;
  const output = runGit(['show', '-s', `--format=${format}`, ref], cwd);
  const [hash = '', subject = '', body = ''] = output.split(FIELD_SEP);

  return {
    hash: hash.trim(),
    subject: subject.trim(),
    body: body.trim(),
  };
};

/**
 * Lists repository-relative file paths modified by a single commit.
 *
 * Passes `-m --first-parent` to `git diff-tree` so merge commits (such as a
 * release PR merged with "Create a merge commit") report every file introduced
 * onto the target branch rather than returning an empty diff.
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} [ref='HEAD'] - Git ref or commit SHA to inspect.
 * @returns {string[]} Repository-relative file paths touched by `ref`.
 */
export const getChangedFilesInCommit = (cwd, ref = 'HEAD') => {
  const output = runGit(['diff-tree', '--no-commit-id', '--name-only', '-r', '-m', '--first-parent', ref], cwd);

  if (!output) {
    return [];
  }

  return output
    .split('\n')
    .map((file) => file.trim())
    .filter(Boolean);
};

/**
 * Finds the commit SHA on the target branch's first-parent history that added `filePath`.
 *
 * Uses `--first-parent -m --diff-filter=A` so both squash-merged and merge-committed
 * release PRs resolve to the exact commit on `main` / `release-*` that introduced
 * `release-notes/vX.Y.Z.md`.
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} filePath - Repository-relative path (for example, `'release-notes/v4.1.0.md'`).
 * @param {string} [ref='HEAD'] - Git ref to search backwards from.
 * @returns {string | null} Full commit SHA, or `null` if no matching commit is found.
 */
export const getCommitAddingFile = (cwd, filePath, ref = 'HEAD') => {
  const output = runGit(['log', ref, '--first-parent', '-m', '-n', '1', '--diff-filter=A', '--format=%H', '--', filePath], cwd);
  const hash = output.split('\n')[0]?.trim();

  return hash || null;
};

/**
 * Reads all immutable `vX.Y.Z.md` release note files from the `release-notes/`
 * directory (ignoring any non-matching files or missing directories).
 *
 * Each returned object strips the leading `v` and trailing `.md` from the
 * filename to derive its SemVer `version` string (for example, `v4.0.1.md` -> `'4.0.1'`).
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} [dirName='release-notes'] - Relative directory path containing per-release Markdown files.
 * @returns {Array<{ version: string, file: string, content: string }>} Loaded release note descriptors (empty array if directory does not exist).
 */
export const readReleaseNotesDirectory = (cwd, dirName = 'release-notes') => {
  const fullDir = path.join(cwd, dirName);

  if (!fs.existsSync(fullDir)) {
    return [];
  }

  return fs
    .readdirSync(fullDir)
    .filter((file) => /^v\d+\.\d+\.\d+\.md$/.test(file))
    .map((file) => {
      const version = file.slice(1, -3);
      const content = fs.readFileSync(path.join(fullDir, file), 'utf8');

      return { version, file, content };
    });
};

/**
 * Updates the root `version` field in `package.json` and `package-lock.json`
 * (both top-level `version` and `packages[""].version`) directly on disk without
 * invoking `npm install`.
 *
 * Only writes files whose version actually changed, preserving 2-space JSON
 * indentation and a trailing newline so diffs stay minimal.
 *
 * @param {string} cwd - Repository working directory.
 * @param {string} nextVersion - Target SemVer string without leading `v` (for example, `'4.1.0'`).
 * @returns {string[]} Repository-relative paths of the files that were modified (subset of `['package.json', 'package-lock.json']`).
 */
export const updatePackageVersions = (cwd, nextVersion) => {
  const updatedFiles = [];
  const packageJsonPath = path.join(cwd, 'package.json');

  if (fs.existsSync(packageJsonPath)) {
    const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

    if (pkg.version !== nextVersion) {
      pkg.version = nextVersion;
      fs.writeFileSync(packageJsonPath, `${JSON.stringify(pkg, null, 2)}\n`, 'utf8');
      updatedFiles.push('package.json');
    }
  }

  const packageLockPath = path.join(cwd, 'package-lock.json');

  if (fs.existsSync(packageLockPath)) {
    const lock = JSON.parse(fs.readFileSync(packageLockPath, 'utf8'));
    let changed = false;

    if (lock.version !== nextVersion) {
      lock.version = nextVersion;
      changed = true;
    }

    if (lock.packages && lock.packages[''] && lock.packages[''].version !== nextVersion) {
      lock.packages[''].version = nextVersion;
      changed = true;
    }

    if (changed) {
      fs.writeFileSync(packageLockPath, `${JSON.stringify(lock, null, 2)}\n`, 'utf8');
      updatedFiles.push('package-lock.json');
    }
  }

  return updatedFiles;
};
