/**
 * @file Markdown formatting for per-release notes (`release-notes/vX.Y.Z.md`)
 * and deterministic `CHANGELOG.md` regeneration.
 */

import { compareSemVer, parseSemVer } from './semver.mjs';

export const GENERATED_START_MARKER = '<!-- generated-release-notes:start -->';
export const GENERATED_END_MARKER = '<!-- generated-release-notes:end -->';
export const LEGACY_CHANGELOG_MARKER = '<!-- legacy-changelog -->';

/**
 * Formats a single breaking-change commit as a Markdown bullet line for the
 * `### ⚠ BREAKING CHANGES` section.
 *
 * Prefers the explicit `BREAKING CHANGE:` footer explanation when present,
 * falling back to the commit's header description (for `!:` commits).
 *
 * @example
 * formatBreakingLine({ scope: 'api', breakingDescription: 'v1 removed', description: 'drop v1' })
 * // => '- **api:** v1 removed'
 *
 * @param {object} commit - Parsed Conventional Commit object with `breaking: true`.
 * @param {string | null} commit.scope - Optional commit scope.
 * @param {string | null} commit.breakingDescription - Optional `BREAKING CHANGE:` footer description.
 * @param {string} commit.description - Fallback commit header description.
 * @returns {string} Formatted Markdown bullet line.
 */
const formatBreakingLine = (commit) => {
  const scopePrefix = commit.scope ? `**${commit.scope}:** ` : '';
  const message = commit.breakingDescription ?? commit.description;

  return `- ${scopePrefix}${message}`;
};

/**
 * Formats a single parsed commit as a Markdown bullet line with bold scope prefix,
 * optional GitHub PR/issue link, and clickable 7-character short commit SHA link.
 *
 * Output format matches the existing `CHANGELOG.md` convention so newly generated
 * sections blend seamlessly with pre-migration history.
 *
 * @example
 * formatCommitLine(
 *   { scope: 'DTFS2-8801', description: 'fix logout', prNumber: '5178', hash: '141bef6155...' },
 *   'https://github.com/UK-Export-Finance/dtfs2',
 * )
 * // => '- **DTFS2-8801:** fix logout ([#5178](.../issues/5178)) ([141bef6](.../commit/141bef6155...))'
 *
 * @param {object} commit - Parsed Conventional Commit object.
 * @param {string | null} commit.scope - Optional commit scope.
 * @param {string} commit.description - Commit description without trailing PR suffix.
 * @param {string | null} commit.prNumber - Optional GitHub PR number.
 * @param {string} commit.hash - Full commit SHA.
 * @param {string} repoUrl - Base repository URL (for example, `https://github.com/UK-Export-Finance/dtfs2`).
 * @returns {string} Formatted Markdown list item.
 */
const formatCommitLine = (commit, repoUrl) => {
  const scopePrefix = commit.scope ? `**${commit.scope}:** ` : '';
  const prPart = commit.prNumber ? ` ([#${commit.prNumber}](${repoUrl}/issues/${commit.prNumber}))` : '';
  const shortHash = commit.hash.slice(0, 7);
  const commitPart = ` ([${shortHash}](${repoUrl}/commit/${commit.hash}))`;

  return `- ${scopePrefix}${commit.description}${prPart}${commitPart}`;
};

/**
 * Returns a new array of commits sorted case-insensitively by scope (unscoped commits first),
 * then alphabetically by description.
 *
 * Deterministic ordering keeps diffs minimal when a release PR is updated with
 * additional commits.
 *
 * @param {Array<{ scope: string | null, description: string }>} commits - Commits to sort (not mutated).
 * @returns {Array<{ scope: string | null, description: string }>} Sorted shallow copy of `commits`.
 */
const sortCommits = (commits) =>
  [...commits].sort((a, b) => {
    const scopeA = (a.scope ?? '').toLowerCase();
    const scopeB = (b.scope ?? '').toLowerCase();

    if (scopeA !== scopeB) {
      return scopeA.localeCompare(scopeB);
    }

    return a.description.toLowerCase().localeCompare(b.description.toLowerCase());
  });

/**
 * Renders the complete Markdown document for a single immutable `release-notes/vX.Y.Z.md` file.
 *
 * Produces a `## [version](compare-link) (YYYY-MM-DD)` heading (or plain `## version (YYYY-MM-DD)`
 * if no previous tag exists), followed by non-empty sections in fixed order:
 * 1. `### ⚠ BREAKING CHANGES`
 * 2. `### Features`
 * 3. `### Bug Fixes`
 *
 * Note that a breaking `feat!` or `fix!` commit appears in both `### ⚠ BREAKING CHANGES`
 * and its corresponding `### Features` / `### Bug Fixes` section, matching Conventional
 * Changelog conventions.
 *
 * @param {object} options - Formatting inputs.
 * @param {string} options.version - Target release version (`major.minor.patch`, without leading `v`).
 * @param {string | null} options.previousTag - Previous git tag used to build the GitHub compare URL, or `null` for an initial release.
 * @param {string} options.date - Release date in `YYYY-MM-DD` format.
 * @param {Array<object>} options.commits - Parsed releasable commits to include in this release.
 * @param {string} options.repoUrl - Base GitHub repository URL.
 * @returns {string} Formatted Markdown release notes ending with a single trailing newline.
 */
export const formatReleaseNotes = ({ version, previousTag, date, commits, repoUrl }) => {
  const heading = previousTag ? `## [${version}](${repoUrl}/compare/${previousTag}...v${version}) (${date})` : `## ${version} (${date})`;

  const breakingCommits = sortCommits(commits.filter((commit) => commit.breaking));
  const features = sortCommits(commits.filter((commit) => commit.type === 'feat'));
  const bugFixes = sortCommits(commits.filter((commit) => commit.type === 'fix'));

  const sections = [heading];

  if (breakingCommits.length > 0) {
    const lines = breakingCommits.map((commit) => {
      if (commit.type === 'feat' || commit.type === 'fix') {
        return formatBreakingLine(commit);
      }

      const line = formatCommitLine(commit, repoUrl);

      return commit.breakingDescription && commit.breakingDescription !== commit.description ? `${line}\n\n  ${commit.breakingDescription}` : line;
    });
    sections.push(['### ⚠ BREAKING CHANGES', '', ...lines].join('\n'));
  }

  if (features.length > 0) {
    const lines = features.map((commit) => formatCommitLine(commit, repoUrl));
    sections.push(['### Features', '', ...lines].join('\n'));
  }

  if (bugFixes.length > 0) {
    const lines = bugFixes.map((commit) => formatCommitLine(commit, repoUrl));
    sections.push(['### Bug Fixes', '', ...lines].join('\n'));
  }

  return `${sections.join('\n\n')}\n`;
};

/**
 * Extracts the pre-migration historical section from an existing `CHANGELOG.md`
 * so legacy release entries (`v4.0.0` and earlier) are preserved verbatim across
 * every regeneration.
 *
 * - On subsequent runs (when `<!-- legacy-changelog -->` is already present),
 *   returns everything after that marker.
 * - On the very first migration run (no marker yet), treats everything starting
 *   from the first `## ` heading onward as legacy history.
 *
 * @param {string} existingChangelog - Current contents of `CHANGELOG.md`.
 * @returns {string} Trimmed legacy changelog content, or an empty string if none exists.
 */
const extractLegacyChangelogSection = (existingChangelog) => {
  if (!existingChangelog || !existingChangelog.trim()) {
    return '';
  }

  const legacyIdx = existingChangelog.indexOf(LEGACY_CHANGELOG_MARKER);

  if (legacyIdx !== -1) {
    return existingChangelog.slice(legacyIdx + LEGACY_CHANGELOG_MARKER.length).trim();
  }

  // First migration: treat everything from the first `## ` release heading onward as legacy history
  const firstReleaseIdx = existingChangelog.search(/^##\s+/m);

  if (firstReleaseIdx !== -1) {
    return existingChangelog.slice(firstReleaseIdx).trim();
  }

  return '';
};

/**
 * Deterministically rebuilds the entire `CHANGELOG.md` from immutable
 * `release-notes/v*.md` files sorted by SemVer descending, preserving any
 * pre-migration legacy history below `<!-- legacy-changelog -->`.
 *
 * This function is idempotent: passing its output back as `existingChangelog`
 * produces byte-for-byte identical Markdown. Because `CHANGELOG.md` is always
 * reconstructed from `release-notes/`, resolving a `CHANGELOG.md` conflict in
 * favour of `main` during a hotfix back-merge can never permanently drop history.
 *
 * @param {object} options - Changelog build inputs.
 * @param {Array<{ version: string, content: string }>} options.releaseNotesEntries - Loaded per-release note entries from `release-notes/`.
 * @param {string} [options.existingChangelog=''] - Existing `CHANGELOG.md` contents used to retain pre-migration history.
 * @returns {string} Complete regenerated `CHANGELOG.md` document ending with a trailing newline.
 */
export const buildChangelog = ({ releaseNotesEntries, existingChangelog = '' }) => {
  const sortedEntries = [...releaseNotesEntries]
    .map((entry) => ({
      ...entry,
      parsed: parseSemVer(entry.version),
    }))
    .filter((entry) => entry.parsed !== null)
    .sort((a, b) => compareSemVer(b.parsed, a.parsed));

  const generatedBlock = sortedEntries.map((entry) => entry.content.trim()).join('\n\n');
  const legacySection = extractLegacyChangelogSection(existingChangelog);

  const parts = ['# Changelog', GENERATED_START_MARKER];

  if (generatedBlock) {
    parts.push(generatedBlock);
  }

  parts.push(GENERATED_END_MARKER);

  if (legacySection) {
    parts.push(LEGACY_CHANGELOG_MARKER);
    parts.push(legacySection);
  }

  return `${parts.join('\n\n')}\n`;
};
