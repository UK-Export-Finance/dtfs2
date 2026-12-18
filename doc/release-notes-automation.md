# Automated Release Notes & Versioning

This document explains how automated release notes PRs, `CHANGELOG.md`
regeneration, version bumping, and GitHub Releases work in this repository.

For back-merging release branches to `main`, see
[Merging releases back to main](./merging-releases-to-main.md).

## Overview

The [Automated release workflow](../.github/workflows/publish.yml) runs on every
push to `main` and `release-*` branches (excluding `release-*-rc`). It executes
the zero-dependency Node.js automation in
[`.github/scripts/release-notes/`](../.github/scripts/release-notes/index.mjs).

The design solves two problems that fragile ancestry-based tools (such as
Release Please) struggle with:

1. **Automated release notes PRs on `main` and `release-*` branches** for
   unreleased Conventional Commits (`feat`, `fix`, and breaking changes).
2. **Never losing release history when back-merging hotfixes** from an older
   release branch (for example, `release-4.0.1` merged into a `main` that has
   already moved to `4.1.0`), regardless of whether the back-merge used a merge
   commit, squash-merge, or cherry-pick.

## End-to-End Lifecycle

The workflow operates in two modes depending on what was pushed to `main` or
`release-*`:

```text
Push to `main` or `release-*` (excluding `release-*-rc`)
  │
  ├─ Is HEAD an untagged merged release PR?
  │    ├─ YES ──► Create git tag `vX.Y.Z` + GitHub Release using `release-notes/vX.Y.Z.md`
  │    └─ NO  ──► Collect commits via `git log HEAD --not --tags=v*`
  │                 │
  │                 ├─ Filter to unreleased Conventional Commits (`feat`, `fix`, breaking)
  │                 │  and deduplicate against `release-notes/v*.md` + `CHANGELOG.md`
  │                 │
  │                 ├─ None found? ──► Exit cleanly (no PR created)
  │                 │
  │                 └─ Commits found:
  │                      1. Compute next SemVer version for this branch
  │                      2. Write `release-notes/vX.Y.Z.md`
  │                      3. Regenerate `CHANGELOG.md` from all `release-notes/v*.md`
  │                      4. Bump root `package.json` & `package-lock.json`
  │                      5. Force-update branch `chore/release-notes--<target-branch>`
  │                      6. Open or update PR targeting `<target-branch>`
```

### Why the PR branch uses `chore/release-notes--<branch>`

Release deployment workflows ([`release.yml`](../.github/workflows/release.yml)
and [`test.yml`](../.github/workflows/test.yml)) match `release-*` branches.
Naming the bot branch `chore/release-notes--<branch>` (for example,
`chore/release-notes--main` or `chore/release-notes--release-4.0.1`) guarantees
it never matches `release-*` and never triggers accidental deployments.

## How Hotfix Back-Merges Preserve History

Three design choices make hotfix back-merges safe:

### 1. Immutable per-release files (`release-notes/vX.Y.Z.md`)

Instead of appending directly to a single mutable `CHANGELOG.md`, each release
creates its own file:

- `release-4.0.1` creates `release-notes/v4.0.1.md`.
- `main` creates `release-notes/v4.1.0.md`.

When `release-4.0.1` is merged back into `main`, `release-notes/v4.0.1.md` and
`release-notes/v4.1.0.md` are **separate files** and never conflict.

### 2. Deterministic `CHANGELOG.md` regeneration

`CHANGELOG.md` is rebuilt from scratch on every release PR by sorting all
`release-notes/v*.md` files in descending SemVer order (`4.1.1`, `4.1.0`,
`4.0.1`, …) above a `<!-- legacy-changelog -->` marker that preserves all
historical pre-migration releases (`4.0.0` and earlier) verbatim.

Even if a `CHANGELOG.md` conflict occurs during a hotfix back-merge and is
resolved in favour of `main`, the next release run regenerates `CHANGELOG.md`
from `release-notes/` and automatically restores `4.0.1` in its exact SemVer
position.

### 3. Tag- and content-based deduplication

Unreleased commits are collected in two layers:

1. **Git tag exclusion**: `git log HEAD --not --tags=v*` excludes every commit
   reachable from _any_ `v*` tag in the repository (including hotfix tags from
   older release branches).
2. **Release-note deduplication**: Any commit whose PR number (for example,
   `#6001`) or normalised `(scope, description)` already appears in an existing
   `release-notes/v*.md` file or `CHANGELOG.md` is skipped.

This means that even if a hotfix is back-merged via **squash-merge** or
**cherry-pick** (creating a new commit SHA with no merge parent), its commits
are not duplicated in `main`'s next release notes and old releases are never
re-proposed.

## Version Calculation Rules

Version selection is handled by `computeNextVersion` in
[semver.mjs](../.github/scripts/release-notes/semver.mjs):

| Branch pattern    | Behaviour                                                                                                                                                                                                                                                                                                                                                                               |
| ----------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `main`            | Bumps from the **highest SemVer tag across the entire repo** using Conventional Commits (`breaking` → major, `feat` → minor, `fix` → patch). Older maintenance tags (for example, `v4.0.1` when `main` is on `v4.1.0`) are naturally ignored, while newer patch tags on the same line (for example, `v4.0.1` when `main` is on `v4.0.0`) prevent collisions so `main` bumps to `4.0.2`. |
| `release-X.Y.Z`   | Uses `X.Y.Z` if `vX.Y.Z` does not exist yet. Once `vX.Y.Z` is tagged, subsequent fixes on that branch bump patch from the highest existing `vX.Y.*` tag (for example, `4.0.1` → `4.0.2`).                                                                                                                                                                                               |
| `release-X.Y`     | Bumps patch from the highest existing `vX.Y.*` tag, or `X.Y.0` if none exists.                                                                                                                                                                                                                                                                                                          |
| Other `release-*` | Bumps from the highest reachable `v*` tag on that branch, incrementing patch if the candidate tag already exists.                                                                                                                                                                                                                                                                       |

### Manual version override (`Release-As`)

To force a specific next version (for example, a major release), include a
`Release-As:` footer in an unreleased commit body:

```text
chore(release): prepare 5.0.0 release

Release-As: 5.0.0
```

If `v5.0.0` already exists as a tag, the script throws an error rather than
overwriting or duplicating an existing release.

## Commit Rules

Only releasable Conventional Commits trigger or appear in a release notes PR:

- `feat(scope): description (#123)` — listed under **Features** (minor bump).
- `fix(scope): description (#123)` — listed under **Bug Fixes** (patch bump).
- `type(scope)!: description` or a `BREAKING CHANGE: ...` footer — listed under
  **⚠ BREAKING CHANGES** (major bump).

Non-releasable types (`chore`, `docs`, `refactor`, `test`, `ci`, `style`,
`build`, `perf`, `revert` without a breaking change) are ignored unless they
carry a `Release-As:` footer.

## Module Architecture

All scripts live in `.github/scripts/release-notes/` and use built-in Node.js
APIs only (no `npm ci` step is required in CI):

| File                                                                                | Responsibility                                                                                                                              |
| ----------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| [`index.mjs`](../.github/scripts/release-notes/index.mjs)                           | CLI entrypoint, merged release detection, release planning, working-tree updates, and PR/release orchestration.                             |
| [`semver.mjs`](../.github/scripts/release-notes/semver.mjs)                         | SemVer parsing, comparison, bumping, and branch-aware next-version calculation.                                                             |
| [`commits.mjs`](../.github/scripts/release-notes/commits.mjs)                       | Conventional Commit parsing, `Release-As` detection, and PR/description deduplication against prior releases.                               |
| [`markdown.mjs`](../.github/scripts/release-notes/markdown.mjs)                     | Formatting `release-notes/vX.Y.Z.md` and deterministic `CHANGELOG.md` regeneration with legacy history preservation.                        |
| [`git.mjs`](../.github/scripts/release-notes/git.mjs)                               | Safe `execFileSync('git', ...)` helpers, tag queries, commit log extraction, and root `package.json` / `package-lock.json` version bumping. |
| [`github-api.mjs`](../.github/scripts/release-notes/github-api.mjs)                 | Native `fetch` GitHub REST API helpers for creating/updating PRs, applying labels, and creating GitHub Releases.                            |
| [`release-notes.test.mjs`](../.github/scripts/release-notes/release-notes.test.mjs) | Unit tests and real temporary-git-repo integration tests for merge-commit and cherry-pick/squash hotfix back-merges.                        |

## Running Locally

### Preview the next release PR without modifying files

```bash
node .github/scripts/release-notes/index.mjs --dry-run
```

You can also simulate another target branch:

```bash
TARGET_BRANCH=release-4.0.1 node .github/scripts/release-notes/index.mjs --dry-run
```

### Run the test suite

```bash
node --test .github/scripts/release-notes/release-notes.test.mjs
```

## Merging a Release Branch Back to `main`

After a release (or hotfix) is published on a `release-*` branch (for example,
`release-4.0.1` tagged as `v4.0.1`), follow these steps to bring its changes
and release notes back into `main`:

1. **Fetch the latest branches and tags:**

   ```bash
   git fetch origin --tags
   ```

2. **Create a back-merge branch from `origin/main`:**

   ```bash
   git switch -c chore/merge-4.0.1 origin/main
   ```

3. **Merge the tagged release commit:**

   ```bash
   git merge --no-ff v4.0.1
   ```

4. **Resolve any conflicts:**
   - **Code files**: resolve normally, keeping both the hotfix and newer `main`
     changes.
   - **`release-notes/v4.0.1.md`**: this is a new file unique to `4.0.1` and
     will not conflict—always keep it.
   - **`CHANGELOG.md`, `package.json`, and `package-lock.json`**: if `main` is
     already ahead (for example, `4.1.0` vs `4.0.1`), keep `main`'s version:

     ```bash
     git checkout --ours CHANGELOG.md package.json package-lock.json
     git add CHANGELOG.md package.json package-lock.json
     ```

     _(If the hotfix intentionally changed npm dependencies, resolve
     `package.json` and regenerate `package-lock.json` instead of taking
     `--ours`.)_

     Keeping `main`'s `CHANGELOG.md` during conflict resolution will **not**
     lose `4.0.1`: the next release PR on `main` deterministically rebuilds
     `CHANGELOG.md` from every file in `release-notes/` and automatically
     places `4.0.1` in exact SemVer order.

5. **Commit, push, and open a PR to `main`:**

   ```bash
   git commit -m "chore(merge): merge release-4.0.1 to main"
   git push -u origin chore/merge-4.0.1
   ```

   Merge the PR using **Create a merge commit** (recommended to keep Git
   ancestry clean). Even if a hotfix is squash-merged or cherry-picked, its
   commits will not be duplicated in `main`'s next release as long as
   `release-notes/v4.0.1.md` is brought across.

For detailed ancestry-repair steps (if needed for older pre-migration releases),
see [Merging releases back to main](./merging-releases-to-main.md).

## Removing Unwanted Commits from Release Notes

If a PR was merged without squashing and left noisy intermediate `fix:` or
`feat:` commits in the generated notes, you can clean them up either **before**
or **after** merging the release PR.

### Before merging the release PR

> **Important:** Every new push to `main` (or `release-*`) force-updates the
> `chore/release-notes--<branch>` PR branch from scratch, which will overwrite
> manual edits on that PR branch. Wait until you are ready to merge the release
> PR before editing it.

1. Check out the open release PR branch:

   ```bash
   git fetch origin
   git switch chore/release-notes--main
   ```

   _(Replace `main` with `release-4.0.1` for a release branch PR.)_

2. Delete the unwanted bullet lines from both `release-notes/vX.Y.Z.md` and the
   matching section of `CHANGELOG.md`.
3. Commit and push your cleanup commit directly to the release PR branch:

   ```bash
   git add release-notes/vX.Y.Z.md CHANGELOG.md
   git commit -m "chore(release-notes): remove intermediate commits from vX.Y.Z notes"
   git push origin chore/release-notes--main
   ```

4. **Merge the release PR immediately** (before another PR is merged into the
   target branch). The workflow will tag `vX.Y.Z` and publish the GitHub Release
   using your cleaned-up `release-notes/vX.Y.Z.md`.

### After the release PR has already been merged

1. Open a normal PR to `main` (using a `chore(...)` commit title so it does not
   trigger a new release) that removes the unwanted lines from
   `release-notes/vX.Y.Z.md` and `CHANGELOG.md`.
2. Merge that PR. Because future releases rebuild `CHANGELOG.md` from
   `release-notes/v*.md`, your cleaned-up notes are preserved permanently.
3. Optionally edit the published GitHub Release description in the GitHub UI so
   it matches the updated `release-notes/vX.Y.Z.md`.

## Troubleshooting

- **No release PR was created after a push**: Check whether any unreleased
  commits since the last `v*` tag are `feat`, `fix`, or breaking changes. Pure
  `chore`/`docs`/`test` commits do not open a release PR.
- **Release PR merged, but no GitHub Release appeared**: Verify that
  `secrets.RELEASE_TOKEN` is valid and has `contents: write` permission, and
  check the **Automated release** workflow logs for the merge commit on the
  target branch.
- **Back-merged hotfix `CHANGELOG.md` conflict**: Keep `main`'s `CHANGELOG.md`,
  `package.json`, and `package-lock.json`, and ensure the hotfix's
  `release-notes/vX.Y.Z.md` file is kept. The next release PR on `main` will
  automatically regenerate `CHANGELOG.md` with every version in SemVer order.
