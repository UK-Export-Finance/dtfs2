/**
 * @file SemVer parsing, comparison, bumping, and branch-aware next-version calculation.
 *
 * Keeps version selection predictable across both `main` and maintenance `release-*`
 * branches without needing a mutable manifest file (like `.release-please-manifest.json`).
 */

/** Matches `v4.1.0` or `4.1.0`. */
const SEMVER_REGEX = /^v?(\d+)\.(\d+)\.(\d+)$/;

/** Matches exact release branch names like `release-4.0.1`. */
const RELEASE_BRANCH_EXACT_REGEX = /^release-(\d+)\.(\d+)\.(\d+)$/;

/** Matches minor maintenance branch names like `release-4.0`. */
const RELEASE_BRANCH_MINOR_REGEX = /^release-(\d+)\.(\d+)$/;

/**
 * Parses a SemVer string (with or without a leading `v`) into numeric components.
 *
 * Leading and trailing whitespace is ignored. Pre-release or build metadata suffixes
 * (such as `4.1.0-rc.1`) are intentionally rejected so only stable release tags
 * (`vX.Y.Z`) participate in version calculations.
 *
 * @example
 * parseSemVer('v4.1.0') // => { major: 4, minor: 1, patch: 0 }
 * parseSemVer('4.1.0')  // => { major: 4, minor: 1, patch: 0 }
 * parseSemVer('v4.1.0-rc.1') // => null
 *
 * @param {string} value - Version string or git tag to parse.
 * @returns {{ major: number, minor: number, patch: number } | null} Parsed numeric SemVer components, or `null` if the input is not a valid `X.Y.Z` version.
 */
export const parseSemVer = (value) => {
  if (typeof value !== 'string') {
    return null;
  }

  const match = value.trim().match(SEMVER_REGEX);

  if (!match) {
    return null;
  }

  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
  };
};

/**
 * Formats a parsed SemVer object as a `major.minor.patch` string without a `v` prefix.
 *
 * Used wherever bare version numbers are required, such as `package.json`,
 * `package-lock.json`, PR titles, and release-note headings.
 *
 * @example
 * formatSemVer({ major: 4, minor: 1, patch: 0 }) // => '4.1.0'
 *
 * @param {{ major: number, minor: number, patch: number }} version - Parsed SemVer components.
 * @returns {string} Formatted SemVer string (for example, `'4.1.0'`).
 */
export const formatSemVer = ({ major, minor, patch }) => `${major}.${minor}.${patch}`;

/**
 * Compares two parsed SemVer objects in ascending order (`a` before `b` when `a < b`).
 *
 * Suitable as an `Array.prototype.sort` comparator: pass `(a, b) => compareSemVer(a, b)`
 * for ascending order or `(a, b) => compareSemVer(b, a)` for descending (newest-first) order.
 *
 * @param {{ major: number, minor: number, patch: number }} a - First version to compare.
 * @param {{ major: number, minor: number, patch: number }} b - Second version to compare.
 * @returns {number} Negative number if `a < b`, `0` if equal, or positive number if `a > b`.
 */
export const compareSemVer = (a, b) => {
  if (a.major !== b.major) {
    return a.major - b.major;
  }

  if (a.minor !== b.minor) {
    return a.minor - b.minor;
  }

  return a.patch - b.patch;
};

/**
 * Filters a list of raw git tag names down to valid SemVer tags and sorts them
 * in descending SemVer order (highest version first).
 *
 * Any non-SemVer tags (such as `v4.0.0-rc` or ad-hoc labels) are silently skipped
 * so callers can safely take index `0` as the latest stable version.
 *
 * @example
 * sortTagsDescending(['v4.0.0', 'v4.1.0', 'v4.0.1', 'notes'])
 * // => [{ tag: 'v4.1.0', parsed: ... }, { tag: 'v4.0.1', parsed: ... }, { tag: 'v4.0.0', parsed: ... }]
 *
 * @param {string[]} tags - Unsorted list of git tag names.
 * @returns {Array<{ tag: string, parsed: { major: number, minor: number, patch: number } }>} Valid SemVer tags ordered from highest to lowest.
 */
export const sortTagsDescending = (tags) =>
  tags
    .map((tag) => ({ tag, parsed: parseSemVer(tag) }))
    .filter(({ parsed }) => parsed !== null)
    .sort((a, b) => compareSemVer(b.parsed, a.parsed));

/**
 * Returns a new SemVer object incremented according to the requested bump level.
 *
 * Follows standard Semantic Versioning reset rules:
 * - `'major'` increments `major` and resets `minor` and `patch` to `0`.
 * - `'minor'` increments `minor` and resets `patch` to `0`.
 * - `'patch'` (or any fallback) increments `patch` only.
 *
 * @param {{ major: number, minor: number, patch: number }} base - Base version to increment (not mutated).
 * @param {'major' | 'minor' | 'patch'} bumpType - SemVer bump level to apply.
 * @returns {{ major: number, minor: number, patch: number }} Newly allocated bumped SemVer object.
 */
export const bumpSemVer = (base, bumpType) => {
  if (bumpType === 'major') {
    return { major: base.major + 1, minor: 0, patch: 0 };
  }

  if (bumpType === 'minor') {
    return { major: base.major, minor: base.minor + 1, patch: 0 };
  }

  return { major: base.major, minor: base.minor, patch: base.patch + 1 };
};

/**
 * Guarantees the returned version does not collide with any existing git tag in
 * the repository by repeatedly incrementing `patch` until an unused version is found.
 *
 * This acts as a safety net when parallel branches (for example, `main` and a
 * hotfix branch) would otherwise compute the same candidate version.
 *
 * @param {{ major: number, minor: number, patch: number }} candidate - Initial candidate version.
 * @param {Set<string>} existingVersionsSet - Set of already-tagged `major.minor.patch` strings.
 * @returns {{ major: number, minor: number, patch: number }} First SemVer object not present in `existingVersionsSet`.
 */
const ensureUnusedVersion = (candidate, existingVersionsSet) => {
  let current = { ...candidate };

  while (existingVersionsSet.has(formatSemVer(current))) {
    current = bumpSemVer(current, 'patch');
  }

  return current;
};

/**
 * Resolves the starting SemVer base for `main` or a non-SemVer `release-*` branch.
 *
 * - On `main`, uses the highest tag across the entire repository so that hotfix
 *   tags published on side branches (e.g. `v4.0.1`) prevent `main` from proposing
 *   a duplicate `4.0.1`, while older maintenance tags (e.g. `v4.0.2` when `main`
 *   is already at `v4.1.0`) are naturally ignored.
 * - On custom `release-*` branches, prefers the highest tag reachable from `HEAD`
 *   so the branch stays on its own history line.
 *
 * @param {string} targetBranch - Name of the branch being released.
 * @param {Array<{ tag: string, parsed: { major: number, minor: number, patch: number } }>} sortedAll - All repo tags sorted descending.
 * @param {Array<{ tag: string, parsed: { major: number, minor: number, patch: number } }>} sortedReachable - Tags reachable from `HEAD` sorted descending.
 * @returns {{ major: number, minor: number, patch: number }} Base SemVer object to bump from (defaults to `0.0.0` if no tags exist).
 */
const resolveBaseVersion = (targetBranch, sortedAll, sortedReachable) => {
  const zeroVersion = { major: 0, minor: 0, patch: 0 };

  if (targetBranch === 'main') {
    return sortedAll[0]?.parsed ?? zeroVersion;
  }

  return sortedReachable[0]?.parsed ?? sortedAll[0]?.parsed ?? zeroVersion;
};

/**
 * Computes the next release version and previous compare tag for a target branch.
 *
 * Branch rules:
 * - **`Release-As` override**: uses the exact requested version (fails if already tagged).
 * - **`release-X.Y.Z`**: uses `X.Y.Z` if `vX.Y.Z` does not exist yet; otherwise bumps
 *   patch from the highest existing `vX.Y.*` tag.
 * - **`release-X.Y`**: bumps patch from the highest existing `vX.Y.*` tag, or `X.Y.0`.
 * - **`main`**: bumps from the highest SemVer tag across the repo so older hotfix tags
 *   (e.g. `v4.0.1` when `main` is at `v4.1.0`) are ignored while avoiding collisions with
 *   newer patch tags on the same line.
 * - **Other `release-*` branches**: bumps from the highest reachable tag on the branch.
 *
 * @param {object} options - Version computation inputs.
 * @param {string} options.targetBranch - Branch name (for example, `main` or `release-4.0.1`).
 * @param {string[]} options.allTags - All SemVer git tags in the repository.
 * @param {string[]} [options.reachableTags=[]] - SemVer git tags reachable from `HEAD`.
 * @param {'major' | 'minor' | 'patch' | null} options.bumpType - Bump level derived from commits.
 * @param {string | null} [options.releaseAs=null] - Optional explicit `Release-As` override version.
 * @returns {{ version: string, previousTag: string | null }} Next version string and previous compare tag.
 * @throws {Error} When `releaseAs` is invalid or already exists as a git tag.
 */
export const computeNextVersion = ({ targetBranch, allTags, reachableTags = [], bumpType, releaseAs = null }) => {
  const sortedAll = sortTagsDescending(allTags);
  const sortedReachable = sortTagsDescending(reachableTags);
  const existingVersions = new Set(sortedAll.map(({ parsed }) => formatSemVer(parsed)));
  const previousTag = sortedReachable[0]?.tag ?? sortedAll[0]?.tag ?? null;

  // 1. Explicit `Release-As: X.Y.Z` override in a commit body
  if (releaseAs) {
    const parsedOverride = parseSemVer(releaseAs);

    if (!parsedOverride) {
      throw new Error(`Invalid Release-As version: "${releaseAs}"`);
    }

    const formattedOverride = formatSemVer(parsedOverride);

    if (existingVersions.has(formattedOverride)) {
      throw new Error(`Release-As version v${formattedOverride} already exists as a tag.`);
    }

    return {
      version: formattedOverride,
      previousTag,
    };
  }

  // 2. Exact version branch (e.g. `release-4.0.1`)
  const exactBranchMatch = targetBranch.match(RELEASE_BRANCH_EXACT_REGEX);

  if (exactBranchMatch) {
    const branchVersion = {
      major: Number(exactBranchMatch[1]),
      minor: Number(exactBranchMatch[2]),
      patch: Number(exactBranchMatch[3]),
    };
    const branchVersionStr = formatSemVer(branchVersion);

    if (!existingVersions.has(branchVersionStr)) {
      return {
        version: branchVersionStr,
        previousTag,
      };
    }

    const sameLineTags = sortedAll.filter(({ parsed }) => parsed.major === branchVersion.major && parsed.minor === branchVersion.minor);
    const lineBase = sameLineTags[0]?.parsed ?? branchVersion;
    const next = ensureUnusedVersion(bumpSemVer(lineBase, 'patch'), existingVersions);

    return {
      version: formatSemVer(next),
      previousTag: sameLineTags[0]?.tag ?? previousTag,
    };
  }

  // 3. Minor maintenance branch (e.g. `release-4.0`)
  const minorBranchMatch = targetBranch.match(RELEASE_BRANCH_MINOR_REGEX);

  if (minorBranchMatch) {
    const major = Number(minorBranchMatch[1]);
    const minor = Number(minorBranchMatch[2]);
    const sameLineTags = sortedAll.filter(({ parsed }) => parsed.major === major && parsed.minor === minor);

    if (sameLineTags.length === 0) {
      const candidate = ensureUnusedVersion({ major, minor, patch: 0 }, existingVersions);

      return {
        version: formatSemVer(candidate),
        previousTag,
      };
    }

    const next = ensureUnusedVersion(bumpSemVer(sameLineTags[0].parsed, 'patch'), existingVersions);

    return {
      version: formatSemVer(next),
      previousTag: sameLineTags[0].tag,
    };
  }

  // 4. `main` or any other `release-*` branch
  const effectiveBump = bumpType ?? 'patch';
  const baseParsed = resolveBaseVersion(targetBranch, sortedAll, sortedReachable);
  const next = ensureUnusedVersion(bumpSemVer(baseParsed, effectiveBump), existingVersions);

  return {
    version: formatSemVer(next),
    previousTag,
  };
};
