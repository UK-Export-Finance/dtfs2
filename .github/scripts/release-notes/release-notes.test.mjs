import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it } from 'node:test';
import { determineBumpType, extractReleasedIdentifiers, filterUnreleasedCommits, parseConventionalCommit } from './commits.mjs';
import { applyReleasePlanToWorkingTree, detectMergedReleaseVersion, planReleaseForBranch } from './index.mjs';
import { buildChangelog, formatReleaseNotes, LEGACY_CHANGELOG_MARKER } from './markdown.mjs';
import { computeNextVersion } from './semver.mjs';

/**
 * Runs a git command inside a temporary test repository with deterministic author metadata.
 *
 * @param {string} cwd - Temporary repository path.
 * @param {...string} args - Arguments passed to `git`.
 * @returns {string} Trimmed standard output.
 */
const git = (cwd, ...args) =>
  execFileSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: {
      ...process.env,
      GIT_AUTHOR_NAME: 'Test User',
      GIT_AUTHOR_EMAIL: 'test@example.com',
      GIT_COMMITTER_NAME: 'Test User',
      GIT_COMMITTER_EMAIL: 'test@example.com',
    },
  }).trim();

/**
 * Creates a fresh temporary git repository initialised at `v4.0.0` with
 * `package.json`, `package-lock.json`, and a legacy `CHANGELOG.md`.
 *
 * @returns {string} Absolute path to the temporary repository directory.
 */
const createTempRepo = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'release-notes-test-'));
  git(dir, 'init', '-b', 'main');
  fs.writeFileSync(path.join(dir, 'package.json'), JSON.stringify({ name: 'dtfs', version: '4.0.0' }, null, 2) + '\n');
  fs.writeFileSync(
    path.join(dir, 'package-lock.json'),
    JSON.stringify({ name: 'dtfs', version: '4.0.0', packages: { '': { name: 'dtfs', version: '4.0.0' } } }, null, 2) + '\n',
  );
  fs.writeFileSync(
    path.join(dir, 'CHANGELOG.md'),
    '# Changelog\n\n## [4.0.0](https://github.com/UK-Export-Finance/dtfs2/compare/v3.2.0...v4.0.0) (2026-11-20)\n\n### Features\n\n- **DTFS2-100:** initial feature\n',
  );
  git(dir, 'add', '.');
  git(dir, 'commit', '-m', 'chore(main): release 4.0.0');
  git(dir, 'tag', 'v4.0.0');
  return dir;
};

describe('semver.computeNextVersion', () => {
  it('bumps main from highest tag across repo and avoids hotfix tag collisions', () => {
    const patchOnMain = computeNextVersion({
      targetBranch: 'main',
      allTags: ['v4.0.0', 'v4.0.1'],
      reachableTags: ['v4.0.0'],
      bumpType: 'patch',
    });
    assert.equal(patchOnMain.version, '4.0.2');

    const minorOnMain = computeNextVersion({
      targetBranch: 'main',
      allTags: ['v4.0.0', 'v4.0.1'],
      reachableTags: ['v4.0.0'],
      bumpType: 'minor',
    });
    assert.equal(minorOnMain.version, '4.1.0');
  });

  it('ignores older hotfix tags when main has already moved to a newer minor', () => {
    const result = computeNextVersion({
      targetBranch: 'main',
      allTags: ['v4.0.0', 'v4.0.1', 'v4.0.2', 'v4.1.0'],
      reachableTags: ['v4.0.0', 'v4.1.0'],
      bumpType: 'patch',
    });
    assert.equal(result.version, '4.1.1');
    assert.equal(result.previousTag, 'v4.1.0');
  });

  it('uses exact version for release-X.Y.Z when untagged, then bumps patch once tagged', () => {
    const first = computeNextVersion({
      targetBranch: 'release-4.0.1',
      allTags: ['v4.0.0', 'v4.1.0'],
      reachableTags: ['v4.0.0'],
      bumpType: 'patch',
    });
    assert.equal(first.version, '4.0.1');

    const second = computeNextVersion({
      targetBranch: 'release-4.0.1',
      allTags: ['v4.0.0', 'v4.0.1', 'v4.1.0'],
      reachableTags: ['v4.0.0', 'v4.0.1'],
      bumpType: 'patch',
    });
    assert.equal(second.version, '4.0.2');
    assert.equal(second.previousTag, 'v4.0.1');
  });

  it('supports release-X.Y maintenance branches', () => {
    const next = computeNextVersion({
      targetBranch: 'release-4.0',
      allTags: ['v4.0.0', 'v4.0.1', 'v4.1.0'],
      reachableTags: ['v4.0.0', 'v4.0.1'],
      bumpType: 'patch',
    });
    assert.equal(next.version, '4.0.2');
  });

  it('respects Release-As override and rejects already-tagged versions', () => {
    const override = computeNextVersion({
      targetBranch: 'main',
      allTags: ['v4.0.0'],
      reachableTags: ['v4.0.0'],
      bumpType: 'patch',
      releaseAs: '5.0.0',
    });
    assert.equal(override.version, '5.0.0');

    assert.throws(
      () =>
        computeNextVersion({
          targetBranch: 'main',
          allTags: ['v4.0.0'],
          reachableTags: ['v4.0.0'],
          bumpType: 'patch',
          releaseAs: '4.0.0',
        }),
      /already exists/,
    );
  });
});

describe('commits parsing and filtering', () => {
  it('parses conventional commits and ignores non-releasable types', () => {
    const feat = parseConventionalCommit({ hash: 'abc1234', subject: 'feat(DTFS2-1): add thing (#10)' });
    assert.equal(feat.releasable, true);
    assert.equal(feat.type, 'feat');
    assert.equal(feat.scope, 'DTFS2-1');
    assert.equal(feat.prNumber, '10');

    const breaking = parseConventionalCommit({
      hash: 'def5678',
      subject: 'chore(api): drop v1',
      body: 'BREAKING CHANGE: v1 endpoints removed',
    });
    assert.equal(breaking.releasable, true);
    assert.equal(breaking.breaking, true);

    const chore = parseConventionalCommit({ hash: '1112222', subject: 'chore(deps): bump foo (#11)' });
    assert.equal(chore.releasable, false);
  });

  it('deduplicates commits already present in release notes by PR number or description', () => {
    const released = extractReleasedIdentifiers([
      '## [4.0.1](https://example.com/compare/v4.0.0...v4.0.1) (2026-12-08)\n\n### Bug Fixes\n\n- **DTFS2-999:** critical hotfix ([#6001](https://example.com/issues/6001)) ([aaaaaaa](https://example.com/commit/aaaaaaa))\n',
    ]);

    const { commits } = filterUnreleasedCommits(
      [
        { hash: 'bbbbbbb', subject: 'fix(DTFS2-999): critical hotfix (#6001)' },
        { hash: 'ccccccc', subject: 'fix(DTFS2-999): critical hotfix (#6099)' },
        { hash: 'ddddddd', subject: 'fix(DTFS2-1000): brand new fix (#6002)' },
      ],
      released,
    );

    assert.equal(commits.length, 1);
    assert.equal(commits[0].prNumber, '6002');
    assert.equal(determineBumpType(commits), 'patch');
  });
});

describe('markdown formatting and changelog regeneration', () => {
  it('sorts per-release notes by SemVer descending and preserves legacy history idempotently', () => {
    const existingChangelog = '# Changelog\n\n## [4.0.0](https://example.com/compare/v3.2.0...v4.0.0) (2026-11-20)\n\n### Features\n\n- old item\n';
    const entries = [
      { version: '4.0.1', content: '## [4.0.1](https://example.com/compare/v4.0.0...v4.0.1) (2026-12-08)\n\n### Bug Fixes\n\n- hotfix\n' },
      { version: '4.1.0', content: '## [4.1.0](https://example.com/compare/v4.0.0...v4.1.0) (2026-12-09)\n\n### Features\n\n- feature\n' },
    ];

    const firstPass = buildChangelog({ releaseNotesEntries: entries, existingChangelog });
    const secondPass = buildChangelog({ releaseNotesEntries: entries, existingChangelog: firstPass });

    assert.equal(firstPass, secondPass);
    assert.ok(firstPass.indexOf('## [4.1.0]') < firstPass.indexOf('## [4.0.1]'));
    assert.ok(firstPass.indexOf('## [4.0.1]') < firstPass.indexOf(LEGACY_CHANGELOG_MARKER));
    assert.ok(firstPass.indexOf(LEGACY_CHANGELOG_MARKER) < firstPass.indexOf('## [4.0.0]'));
  });

  it('formats breaking changes, features, and bug fixes', () => {
    const notes = formatReleaseNotes({
      version: '5.0.0',
      previousTag: 'v4.0.0',
      date: '2026-12-09',
      repoUrl: 'https://github.com/UK-Export-Finance/dtfs2',
      commits: [
        parseConventionalCommit({ hash: '1234567890', subject: 'feat(api)!: change payload (#100)' }),
        parseConventionalCommit({ hash: 'abcdef1234', subject: 'fix(ui): align button (#101)' }),
      ],
    });

    assert.match(notes, /## \[5\.0\.0\]/);
    assert.match(notes, /### ⚠ BREAKING CHANGES/);
    assert.match(notes, /### Features/);
    assert.match(notes, /### Bug Fixes/);
  });
});

describe('end-to-end git hotfix back-merge scenarios', () => {
  it('preserves full history when a hotfix release branch is merged back into main via merge commit', () => {
    const repoDir = createTempRepo();
    const repoUrl = 'https://github.com/UK-Export-Finance/dtfs2';

    try {
      // 1. Advance main with a feature and release v4.1.0
      fs.writeFileSync(path.join(repoDir, 'feature.txt'), 'feat\n');
      git(repoDir, 'add', 'feature.txt');
      git(repoDir, 'commit', '-m', 'feat(DTFS2-500): new main feature (#5500)');

      const plan410 = planReleaseForBranch({ cwd: repoDir, targetBranch: 'main', repoUrl, date: '2026-12-01' });
      assert.equal(plan410.version, '4.1.0');
      applyReleasePlanToWorkingTree(repoDir, plan410);
      git(repoDir, 'add', '.');
      git(repoDir, 'commit', '-m', 'chore(main): release 4.1.0');
      assert.equal(detectMergedReleaseVersion(repoDir, 'HEAD')?.version, '4.1.0');
      git(repoDir, 'tag', 'v4.1.0');

      // 2. Cut hotfix branch release-4.0.1 from v4.0.0 and release v4.0.1
      git(repoDir, 'checkout', '-b', 'release-4.0.1', 'v4.0.0');
      fs.writeFileSync(path.join(repoDir, 'hotfix.txt'), 'hotfix\n');
      git(repoDir, 'add', 'hotfix.txt');
      git(repoDir, 'commit', '-m', 'fix(DTFS2-999): critical hotfix (#6001)');

      const plan401 = planReleaseForBranch({ cwd: repoDir, targetBranch: 'release-4.0.1', repoUrl, date: '2026-12-05' });
      assert.equal(plan401.version, '4.0.1');
      applyReleasePlanToWorkingTree(repoDir, plan401);
      git(repoDir, 'add', '.');
      git(repoDir, 'commit', '-m', 'chore(release-4.0.1): release 4.0.1');
      git(repoDir, 'tag', 'v4.0.1');

      // 3. Merge release-4.0.1 back into main (simulating keeping main's CHANGELOG.md/package.json on conflict)
      git(repoDir, 'checkout', 'main');
      try {
        git(repoDir, 'merge', '--no-ff', 'release-4.0.1', '-m', 'chore(merge): merge release-4.0.1 to main');
      } catch {
        // Resolve conflicts in favour of main's package files and CHANGELOG.md —
        // release-notes/v4.0.1.md has ZERO conflict and is brought in cleanly!
        git(repoDir, 'checkout', '--ours', 'CHANGELOG.md', 'package.json', 'package-lock.json');
        git(repoDir, 'add', 'CHANGELOG.md', 'package.json', 'package-lock.json');
        git(repoDir, 'commit', '--no-edit');
      }

      // Already-tagged v4.0.1 must NOT be misidentified as a new untagged release
      assert.equal(detectMergedReleaseVersion(repoDir, 'HEAD'), null);

      // 4. Land a new fix on main and plan the next release
      fs.writeFileSync(path.join(repoDir, 'main-fix.txt'), 'fix\n');
      git(repoDir, 'add', 'main-fix.txt');
      git(repoDir, 'commit', '-m', 'fix(DTFS2-1000): new fix on main (#6002)');

      const plan411 = planReleaseForBranch({ cwd: repoDir, targetBranch: 'main', repoUrl, date: '2026-12-09' });
      assert.equal(plan411.version, '4.1.1');
      assert.equal(plan411.commits.length, 1);
      assert.equal(plan411.commits[0].prNumber, '6002');

      // Regenerated CHANGELOG.md automatically restores 4.0.1 alongside 4.1.1, 4.1.0, and legacy 4.0.0!
      assert.ok(plan411.changelogContent.includes('## [4.1.1]'));
      assert.ok(plan411.changelogContent.includes('## [4.1.0]'));
      assert.ok(plan411.changelogContent.includes('## [4.0.1]'));
      assert.ok(plan411.changelogContent.includes('## [4.0.0]'));
      assert.ok(plan411.changelogContent.indexOf('## [4.1.1]') < plan411.changelogContent.indexOf('## [4.1.0]'));
      assert.ok(plan411.changelogContent.indexOf('## [4.1.0]') < plan411.changelogContent.indexOf('## [4.0.1]'));
      assert.ok(plan411.changelogContent.indexOf('## [4.0.1]') < plan411.changelogContent.indexOf('## [4.0.0]'));
    } finally {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  });

  it('preserves history and avoids duplicates when a hotfix is cherry-picked / squashed into main without git ancestry', () => {
    const repoDir = createTempRepo();
    const repoUrl = 'https://github.com/UK-Export-Finance/dtfs2';

    try {
      // 1. Release v4.1.0 on main
      fs.writeFileSync(path.join(repoDir, 'feature.txt'), 'feat\n');
      git(repoDir, 'add', 'feature.txt');
      git(repoDir, 'commit', '-m', 'feat(DTFS2-500): new main feature (#5500)');

      const plan410 = planReleaseForBranch({ cwd: repoDir, targetBranch: 'main', repoUrl, date: '2026-12-01' });
      applyReleasePlanToWorkingTree(repoDir, plan410);
      git(repoDir, 'add', '.');
      git(repoDir, 'commit', '-m', 'chore(main): release 4.1.0');
      git(repoDir, 'tag', 'v4.1.0');

      // 2. Release hotfix v4.0.1 on release-4.0.1
      git(repoDir, 'checkout', '-b', 'release-4.0.1', 'v4.0.0');
      fs.writeFileSync(path.join(repoDir, 'hotfix.txt'), 'hotfix\n');
      git(repoDir, 'add', 'hotfix.txt');
      git(repoDir, 'commit', '-m', 'fix(DTFS2-999): critical hotfix (#6001)');
      const hotfixSha = git(repoDir, 'rev-parse', 'HEAD');

      const plan401 = planReleaseForBranch({ cwd: repoDir, targetBranch: 'release-4.0.1', repoUrl, date: '2026-12-05' });
      applyReleasePlanToWorkingTree(repoDir, plan401);
      git(repoDir, 'add', '.');
      git(repoDir, 'commit', '-m', 'chore(release-4.0.1): release 4.0.1');
      git(repoDir, 'tag', 'v4.0.1');

      // 3. Cherry-pick hotfix onto main (no git merge parent!) and bring release-notes/v4.0.1.md
      git(repoDir, 'checkout', 'main');
      git(repoDir, 'cherry-pick', hotfixSha);
      git(repoDir, 'checkout', 'v4.0.1', '--', 'release-notes/v4.0.1.md');
      git(repoDir, 'commit', '-m', 'chore(merge): bring v4.0.1 release notes to main');

      // 4. Add a new fix on main
      fs.writeFileSync(path.join(repoDir, 'main-fix.txt'), 'fix\n');
      git(repoDir, 'add', 'main-fix.txt');
      git(repoDir, 'commit', '-m', 'fix(DTFS2-1000): new fix on main (#6002)');

      const plan411 = planReleaseForBranch({ cwd: repoDir, targetBranch: 'main', repoUrl, date: '2026-12-09' });
      assert.equal(plan411.version, '4.1.1');
      assert.equal(plan411.commits.length, 1);
      assert.equal(plan411.commits[0].prNumber, '6002');
      assert.ok(!plan411.releaseNoteContent.includes('#6001'));
      assert.ok(plan411.changelogContent.includes('## [4.0.1]'));
      assert.ok(plan411.changelogContent.includes('## [4.1.0]'));
      assert.ok(plan411.changelogContent.includes('## [4.1.1]'));
    } finally {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  });
});
