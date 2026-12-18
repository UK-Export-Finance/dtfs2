/**
 * @file Minimal GitHub REST API client using Node's built-in `fetch`.
 *
 * Handles creating/updating release notes pull requests, applying labels,
 * and publishing GitHub Releases (which also create the git tag).
 */

const GITHUB_API_BASE = 'https://api.github.com';

/**
 * Sends an authenticated JSON request to the GitHub REST API (`v2022-11-28`)
 * using Node's built-in `fetch`.
 *
 * HTTP `404` responses are returned as `{ status: 404, data: null }` instead of
 * throwing so callers (such as `getReleaseByTag`) can cleanly check whether a
 * resource already exists. All other non-2xx responses throw an `Error` that
 * includes the HTTP status code and GitHub's error message.
 *
 * @param {string} urlPath - API endpoint path relative to `https://api.github.com` (must start with `/`).
 * @param {object} [options] - Request configuration.
 * @param {string} [options.method='GET'] - HTTP method (`GET`, `POST`, `PATCH`, etc.).
 * @param {string} options.token - GitHub bearer token with `contents: write` / `pull-requests: write` permissions.
 * @param {object} [options.body] - Optional JSON-serialisable request body.
 * @returns {Promise<{ status: number, data: any }>} HTTP status code and parsed JSON payload (`null` for `404` or empty responses).
 * @throws {Error} When the GitHub API responds with a non-404 error status.
 */
const githubRequest = async (urlPath, { method = 'GET', token, body } = {}) => {
  const response = await fetch(`${GITHUB_API_BASE}${urlPath}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });

  if (response.status === 404) {
    return { status: 404, data: null };
  }

  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  if (!response.ok) {
    throw new Error(`GitHub API ${method} ${urlPath} failed (${response.status}): ${data?.message ?? text}`);
  }

  return { status: response.status, data };
};

/**
 * Looks up an existing GitHub Release by its tag name.
 *
 * Called before `createGitHubRelease` to make publishing idempotent if a workflow
 * run is re-triggered for the same merged release commit.
 *
 * @param {object} options - Lookup parameters.
 * @param {string} options.owner - Repository owner or GitHub organisation (for example, `'UK-Export-Finance'`).
 * @param {string} options.repo - Repository name (for example, `'dtfs2'`).
 * @param {string} options.tag - Tag name to look up (for example, `'v4.1.0'`).
 * @param {string} options.token - GitHub bearer token.
 * @returns {Promise<object | null>} GitHub Release object if found, or `null` if no release exists for `tag`.
 */
export const getReleaseByTag = async ({ owner, repo, tag, token }) => {
  const { status, data } = await githubRequest(`/repos/${owner}/${repo}/releases/tags/${encodeURIComponent(tag)}`, { token });

  return status === 404 ? null : data;
};

/**
 * Creates a published (non-draft, non-prerelease) GitHub Release via `POST /repos/:owner/:repo/releases`.
 *
 * GitHub automatically creates the git tag `tag` pointing at `targetCommitish`
 * as part of creating the release, so no separate `git tag` / `git push --tags`
 * command is needed.
 *
 * @param {object} options - Release creation parameters.
 * @param {string} options.owner - Repository owner or organisation.
 * @param {string} options.repo - Repository name.
 * @param {string} options.tag - Tag name to create (for example, `'v4.1.0'`).
 * @param {string} options.name - Display title for the GitHub Release (for example, `'v4.1.0'`).
 * @param {string} options.body - Markdown release notes body (read from `release-notes/vX.Y.Z.md`).
 * @param {string} options.targetCommitish - Commit SHA (the merged release commit) that the tag will point to.
 * @param {string} options.token - GitHub bearer token with `contents: write`.
 * @returns {Promise<object>} Newly created GitHub Release object (including `html_url`).
 */
export const createGitHubRelease = async ({ owner, repo, tag, name, body, targetCommitish, token }) => {
  const { data } = await githubRequest(`/repos/${owner}/${repo}/releases`, {
    method: 'POST',
    token,
    body: {
      tag_name: tag,
      target_commitish: targetCommitish,
      name,
      body,
      draft: false,
      prerelease: false,
      make_latest: 'legacy',
    },
  });

  return data;
};

/**
 * Queries GitHub for an existing **open** pull request matching the exact
 * `(owner:headBranch -> baseBranch)` pair.
 *
 * Because each target branch uses one deterministic head branch
 * (`chore/release-notes--<baseBranch>`), at most one open release PR exists per
 * target branch at any time.
 *
 * @param {object} options - Pull request query parameters.
 * @param {string} options.owner - Repository owner or organisation.
 * @param {string} options.repo - Repository name.
 * @param {string} options.headBranch - Source branch name (for example, `'chore/release-notes--main'`).
 * @param {string} options.baseBranch - Target branch name (for example, `'main'`).
 * @param {string} options.token - GitHub bearer token.
 * @returns {Promise<object | null>} First matching open pull request object, or `null` if none is open.
 */
export const findOpenReleasePr = async ({ owner, repo, headBranch, baseBranch, token }) => {
  const query = new URLSearchParams({
    state: 'open',
    head: `${owner}:${headBranch}`,
    base: baseBranch,
  });

  const { data } = await githubRequest(`/repos/${owner}/${repo}/pulls?${query.toString()}`, { token });

  return Array.isArray(data) && data.length > 0 ? data[0] : null;
};

/**
 * Adds the configured labels (for example, `Type: chore`, `Type: Docs`) to a
 * pull request via the GitHub Issues Labels endpoint.
 *
 * Uses `POST` (additive) rather than `PUT` so any labels added manually by
 * reviewers on the release PR are preserved. No-ops when `labels` is empty.
 *
 * @param {object} options - Label assignment parameters.
 * @param {string} options.owner - Repository owner or organisation.
 * @param {string} options.repo - Repository name.
 * @param {number} options.prNumber - Numeric pull request / issue number.
 * @param {string[]} options.labels - Label names to ensure are present on the PR.
 * @param {string} options.token - GitHub bearer token.
 * @returns {Promise<void>} Resolves once GitHub confirms the labels are applied.
 */
export const ensurePrLabels = async ({ owner, repo, prNumber, labels, token }) => {
  if (!labels || labels.length === 0) {
    return;
  }

  await githubRequest(`/repos/${owner}/${repo}/issues/${prNumber}/labels`, {
    method: 'POST',
    token,
    body: { labels },
  });
};

/**
 * Idempotently opens or updates the release notes pull request for a target branch.
 *
 * - If an open PR from `headBranch` into `baseBranch` already exists, patches its
 *   `title` and `body` in place (for example, updating `4.0.1` -> `4.1.0` when a
 *   `feat` lands after a `fix`) and ensures the configured labels are present.
 * - Otherwise, opens a new pull request and applies the configured labels.
 *
 * @param {object} options - Pull request parameters.
 * @param {string} options.owner - Repository owner or organisation.
 * @param {string} options.repo - Repository name.
 * @param {string} options.headBranch - Source branch holding the generated release notes commit.
 * @param {string} options.baseBranch - Target branch (`main` or `release-*`).
 * @param {string} options.title - Pull request title (for example, `'chore(main): release 4.1.0'`).
 * @param {string} options.body - Pull request Markdown body containing the release notes preview.
 * @param {string[]} [options.labels=[]] - Labels to apply to the pull request.
 * @param {string} options.token - GitHub bearer token with `pull-requests: write`.
 * @returns {Promise<{ pr: object, created: boolean }>} Updated or created PR object and a boolean indicating whether it was newly created.
 */
export const createOrUpdateReleasePr = async ({ owner, repo, headBranch, baseBranch, title, body, labels = [], token }) => {
  const existingPr = await findOpenReleasePr({ owner, repo, headBranch, baseBranch, token });

  if (existingPr) {
    const { data } = await githubRequest(`/repos/${owner}/${repo}/pulls/${existingPr.number}`, {
      method: 'PATCH',
      token,
      body: { title, body },
    });

    await ensurePrLabels({ owner, repo, prNumber: existingPr.number, labels, token });

    return { pr: data, created: false };
  }

  const { data } = await githubRequest(`/repos/${owner}/${repo}/pulls`, {
    method: 'POST',
    token,
    body: {
      title,
      head: headBranch,
      base: baseBranch,
      body,
    },
  });

  await ensurePrLabels({ owner, repo, prNumber: data.number, labels, token });

  return { pr: data, created: true };
};
