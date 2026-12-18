/**
 * @file Conventional Commit parsing, deduplication against prior releases, and bump calculation.
 *
 * Extracts `feat`, `fix`, breaking changes (`!:` or `BREAKING CHANGE:`), and `Release-As:`
 * overrides from raw git commits, while filtering out commits already recorded in prior
 * `release-notes/v*.md` files or `CHANGELOG.md`.
 */

/** Matches `type(scope)!: description` headers (scope and `!` are optional). */
const CONVENTIONAL_HEADER_REGEX = /^([a-zA-Z]+)(?:\(([^)]+)\))?(!)?:\s+(.+)$/;

/** Matches trailing GitHub PR numbers like `(#5178)` at the end of a commit subject. */
const PR_NUMBER_REGEX = /\(#(\d+)\)\s*$/;

/** Matches `Release-As: 5.0.0` (or `v5.0.0`) on its own line in a commit body. */
const RELEASE_AS_REGEX = /^Release-As:\s*v?(\d+\.\d+\.\d+)\s*$/im;

/** Matches `BREAKING CHANGE: ...` or `BREAKING-CHANGE: ...` in a commit body. */
const BREAKING_FOOTER_REGEX = /^BREAKING[ -]CHANGE:\s*(.+)$/im;

/** Matches automated release commit subjects like `chore(main): release 4.1.0 (#5210)`. */
const RELEASE_COMMIT_REGEX = /^chore\([^)]+\):\s+release\s+(\d+\.\d+\.\d+)(?:\s+\(#\d+\))?$/;

/** Conventional Commit types that trigger a release PR (breaking changes always trigger too). */
const RELEASABLE_TYPES = new Set(['feat', 'fix']);

/**
 * Normalises commit scope or description text so equivalent commit messages match
 * during deduplication regardless of casing, extra whitespace, or trailing PR numbers.
 *
 * @example
 * normalizeText('Fix  Login Bug (#5178)') // => 'fix login bug'
 *
 * @param {string} value - Raw commit scope or description text.
 * @returns {string} Lowercased, whitespace-collapsed string with `(#123)` suffixes removed.
 */
const normalizeText = (value) =>
  value
    .toLowerCase()
    .replace(/\(#\d+\)/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Builds a canonical deduplication key from a commit's scope and description.
 *
 * Used by both `extractReleasedIdentifiers` (parsing Markdown bullets) and
 * `filterUnreleasedCommits` (inspecting git commits) so that cherry-picked or
 * squash-merged commits with different SHAs or PR numbers still deduplicate reliably.
 *
 * @example
 * buildDescriptionKey('DTFS2-8801', 'fix logout redirect') // => 'dtfs2-8801::fix logout redirect'
 *
 * @param {string | null} scope - Optional commit scope (for example, `'DTFS2-8801'`).
 * @param {string} description - Commit description text without PR/commit links.
 * @returns {string} Canonical key in the form `normalisedScope::normalisedDescription`.
 */
const buildDescriptionKey = (scope, description) => `${normalizeText(scope ?? '')}::${normalizeText(description)}`;

/**
 * Extracts a SemVer release version from an automated release commit subject.
 *
 * Matches subjects produced by this automation when a release PR is squash-merged
 * into its target branch (for example, `chore(main): release 4.1.0 (#5210)` or
 * `chore(release-4.0.1): release 4.0.1`). Non-release commits return `null`.
 *
 * @param {string} subject - First line of a git commit message.
 * @returns {string | null} Extracted `major.minor.patch` version string, or `null` if not a release commit.
 */
export const extractReleaseVersionFromCommitSubject = (subject) => {
  if (typeof subject !== 'string') {
    return null;
  }

  const match = subject.trim().match(RELEASE_COMMIT_REGEX);

  return match ? match[1] : null;
};

/**
 * Parses a raw git commit into a structured Conventional Commit descriptor.
 *
 * Handles:
 * - Standard Conventional Commit headers: `type(scope): description (#PR)`
 * - Breaking changes via `!:` in the header or `BREAKING CHANGE:` / `BREAKING-CHANGE:` in the body
 * - Manual version overrides via a `Release-As: X.Y.Z` line in the commit body (even on non-conventional or `chore` commits)
 * - Trailing GitHub squash-merge PR numbers such as `(#5178)`
 *
 * Only `feat`, `fix`, and breaking commits are marked `releasable: true`; all other
 * commit types (such as `chore`, `docs`, `refactor`, `test`) are marked `releasable: false`.
 *
 * @param {object} rawCommit - Raw commit details read from git log.
 * @param {string} rawCommit.hash - Full 40-character git commit SHA.
 * @param {string} rawCommit.subject - First line (subject) of the commit message.
 * @param {string} [rawCommit.body=''] - Optional remaining body lines of the commit message.
 * @returns {{
 *   hash: string,
 *   subject: string,
 *   type: string | null,
 *   scope: string | null,
 *   description: string,
 *   prNumber: string | null,
 *   breaking: boolean,
 *   breakingDescription: string | null,
 *   releaseAs: string | null,
 *   releasable: boolean,
 * }} Structured commit descriptor used for filtering, SemVer bumping, and Markdown formatting.
 */
export const parseConventionalCommit = ({ hash, subject, body = '' }) => {
  const trimmedSubject = (subject ?? '').trim();
  const safeBody = body ?? '';

  const headerMatch = trimmedSubject.match(CONVENTIONAL_HEADER_REGEX);
  const releaseAsMatch = safeBody.match(RELEASE_AS_REGEX);
  const releaseAs = releaseAsMatch ? releaseAsMatch[1] : null;

  if (!headerMatch) {
    return {
      hash,
      subject: trimmedSubject,
      type: null,
      scope: null,
      description: trimmedSubject,
      prNumber: null,
      breaking: false,
      breakingDescription: null,
      releaseAs,
      releasable: false,
    };
  }

  const type = headerMatch[1].toLowerCase();
  const scope = headerMatch[2]?.trim() || null;
  const hasBreakingBang = Boolean(headerMatch[3]);
  const rawDescription = headerMatch[4].trim();

  const prMatch = rawDescription.match(PR_NUMBER_REGEX);
  const prNumber = prMatch ? prMatch[1] : null;
  const description = prNumber ? rawDescription.replace(PR_NUMBER_REGEX, '').trim() : rawDescription;

  const breakingFooterMatch = safeBody.match(BREAKING_FOOTER_REGEX);
  const breaking = hasBreakingBang || Boolean(breakingFooterMatch);

  let breakingDescription = null;

  if (breakingFooterMatch) {
    breakingDescription = breakingFooterMatch[1].trim();
  } else if (hasBreakingBang) {
    breakingDescription = description;
  }

  const releasable = RELEASABLE_TYPES.has(type) || breaking;

  return {
    hash,
    subject: trimmedSubject,
    type,
    scope,
    description,
    prNumber,
    breaking,
    breakingDescription,
    releaseAs,
    releasable,
  };
};

/**
 * Scans existing release notes (`release-notes/v*.md`) and `CHANGELOG.md` to build
 * sets of PR numbers and normalised `(scope, description)` keys that have already
 * been published in previous releases.
 *
 * Why this exists: when a hotfix is back-merged from a release branch into `main`
 * via squash-merge or cherry-pick, git creates a brand-new commit SHA that is not
 * reachable from the hotfix's `vX.Y.Z` tag. Checking these identifiers ensures those
 * already-shipped changes are never duplicated in `main`'s next release notes.
 *
 * @param {string[]} releaseNotesContents - Markdown strings from `release-notes/v*.md` files and `CHANGELOG.md`.
 * @returns {{ prNumbers: Set<string>, descriptions: Set<string> }} Lookup sets of already-published PR numbers and canonical description keys.
 */
export const extractReleasedIdentifiers = (releaseNotesContents) => {
  const prNumbers = new Set();
  const descriptions = new Set();

  for (const content of releaseNotesContents) {
    for (const line of content.split('\n')) {
      if (!/^[-*] /.test(line)) {
        continue;
      }

      // Collect any GitHub PR/issue link numbers like `[#5178](...)`
      for (const match of line.matchAll(/\[#(\d+)\]\([^)]+\)/g)) {
        prNumbers.add(match[1]);
      }

      // Strip leading `- `, optional `**scope:** `, and trailing PR/commit links
      const withoutBullet = line.slice(2).trim();
      const scopeMatch = withoutBullet.match(/^\*\*([^*]+):\*\*\s*(.+)$/);
      const scope = scopeMatch ? scopeMatch[1].trim() : '';
      const rest = scopeMatch ? scopeMatch[2] : withoutBullet;
      const cleanedDescription = rest
        .replace(/\(\[#\d+\]\([^)]+\)\)/g, '')
        .replace(/\(\[[0-9a-f]{7,40}\]\([^)]+\)\)/gi, '')
        .trim();

      if (cleanedDescription) {
        descriptions.add(buildDescriptionKey(scope, cleanedDescription));
      }
    }
  }

  return { prNumbers, descriptions };
};

/**
 * Filters raw unreleased commits down to unique, releasable Conventional Commits
 * that have not already been published, and extracts the most recent `Release-As`
 * override if one is present.
 *
 * Commits are skipped if:
 * 1. They are not releasable (not `feat`, `fix`, or breaking).
 * 2. Their PR number already exists in `releasedIdentifiers.prNumbers` or an earlier commit in this batch.
 * 3. Their normalised `(scope, description)` key already exists in `releasedIdentifiers.descriptions` or this batch.
 *
 * Note: `Release-As:` is scanned across non-deduplicated commits (including `chore`
 * commits) so a fresh `chore(release): prepare 5.0.0` commit with a `Release-As: 5.0.0`
 * body still works, while cherry-picked already-released commits carrying an old
 * `Release-As` footer are ignored.
 *
 * @param {Array<{ hash: string, subject: string, body?: string }>} rawCommits - Commits returned by `getUnreleasedRawCommits` (newest first).
 * @param {{ prNumbers: Set<string>, descriptions: Set<string> }} [releasedIdentifiers] - Identifiers already recorded in prior releases.
 * @returns {{ commits: Array<ReturnType<typeof parseConventionalCommit>>, releaseAs: string | null }} Deduplicated releasable commits and optional version override.
 */
export const filterUnreleasedCommits = (rawCommits, releasedIdentifiers = { prNumbers: new Set(), descriptions: new Set() }) => {
  const parsedCommits = rawCommits.map(parseConventionalCommit);
  const releaseAsOverride =
    parsedCommits.find(
      (commit) =>
        commit.releaseAs &&
        !(commit.prNumber && releasedIdentifiers.prNumbers.has(commit.prNumber)) &&
        !releasedIdentifiers.descriptions.has(buildDescriptionKey(commit.scope, commit.description)),
    )?.releaseAs ?? null;

  const seenPrs = new Set(releasedIdentifiers.prNumbers);
  const seenDescriptions = new Set(releasedIdentifiers.descriptions);
  const releasableCommits = [];

  for (const commit of parsedCommits) {
    if (!commit.releasable) {
      continue;
    }

    if (commit.prNumber && seenPrs.has(commit.prNumber)) {
      continue;
    }

    const descriptionKey = buildDescriptionKey(commit.scope, commit.description);

    if (seenDescriptions.has(descriptionKey)) {
      continue;
    }

    if (commit.prNumber) {
      seenPrs.add(commit.prNumber);
    }

    seenDescriptions.add(descriptionKey);
    releasableCommits.push(commit);
  }

  return {
    commits: releasableCommits,
    releaseAs: releaseAsOverride,
  };
};

/**
 * Determines the highest SemVer bump level required by a set of parsed commits.
 *
 * Precedence order:
 * 1. Any breaking change (`!:` or `BREAKING CHANGE:`) -> `'major'`
 * 2. Any `feat` commit -> `'minor'`
 * 3. Any `fix` commit -> `'patch'`
 * 4. Otherwise -> `null` (for example, when triggered solely by a `Release-As` commit)
 *
 * @param {Array<{ type: string | null, breaking: boolean }>} commits - Releasable commits for the upcoming release.
 * @returns {'major' | 'minor' | 'patch' | null} Highest applicable SemVer bump level, or `null` if none apply.
 */
export const determineBumpType = (commits) => {
  if (commits.some((commit) => commit.breaking)) {
    return 'major';
  }

  if (commits.some((commit) => commit.type === 'feat')) {
    return 'minor';
  }

  if (commits.some((commit) => commit.type === 'fix')) {
    return 'patch';
  }

  return null;
};
