import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { buildFeeds, feedResponse } from '../src/config/releaseFeeds.ts';
import { compareVersions, isSemVer } from '../src/config/semver.mjs';
import { buildReleaseCatalog, mergeReleaseTags } from '../scripts/update-release-catalog.mjs';

const site = new URL('https://matroskabatchflow.com/');
const windows = { platform: 'windows', architecture: 'x64', framework: 'winappsdk', distribution: 'direct' };
const releases = [
  {
    version: '1.2.3',
    channel: 'stable',
    targets: [{ ...windows, installations: ['installer', 'standalone'], publishedAt: '2026-12-01T00:00:00Z' }],
  },
  {
    version: '1.2.3-beta.2',
    channel: 'preview',
    targets: [{ ...windows, installations: ['installer'], publishedAt: '2026-11-30T00:00:00Z' }],
  },
];
const id = 'MBF-2026-001';
const summary = { title: 'Risk', message: 'Avoid editing', affectedFrom: '1.2.0' };

test('SemVer comparisons follow prerelease precedence, numeric identifiers and ignore build metadata', () => {
  assert.equal(isSemVer('1.32.6-beta.1'), true);
  assert.equal(isSemVer('1.32.6-beta-1'), true);
  assert.equal(isSemVer('1.32.6-beta.01'), false);
  assert.equal(isSemVer('1.32.6+build-tag'), true);
  assert.equal(compareVersions('1.32.6-beta.10', '1.32.6-beta.2'), 1);
  assert.equal(compareVersions('1.32.6-beta-2', '1.32.6-beta-1'), 1);
  assert.equal(compareVersions('1.32.6-beta.1', '1.32.6'), -1);
  assert.equal(compareVersions('1.32.6+build.1', '1.32.6+build.2'), 0);
  assert.equal(compareVersions('1.0.0-BETA', '1.0.0-alpha'), -1);
});

test('feed versions bound each core component but not numeric prerelease identifiers', () => {
  assert.equal(isSemVer('2147483647.2147483647.2147483647-beta.2147483648'), true);
  for (const version of ['2147483648.0.0', '1.2147483648.0', '1.0.2147483648']) {
    assert.equal(isSemVer(version), false);
  }
});

test('release catalog generation keeps all assets-backed versions and derives channels from SemVer and GitHub', () => {
  const release = (tag_name, prerelease, assets) => ({
    tag_name,
    prerelease,
    published_at: '2026-12-01T00:00:00Z',
    draft: false,
    assets: assets.map(name => ({ name, state: 'uploaded', size: 10 })),
  });
  const releases = [
    release('v1.32.6-beta.10', true, ['MatroskaBatchFlow-1.32.6-beta.10-Windows-x64-Setup.exe',
      'MatroskaBatchFlow-1.32.6-beta.10-Windows-x64-Standalone.zip']),
    release('v1.32.6-beta.2', true, ['MatroskaBatchFlow-1.32.6-beta.2-Windows-x64-WinAppSDK.zip']),
    release('v1.32.6', false, ['MatroskaBatchFlow-1.32.6-Windows-x64-Setup.exe',
      'MatroskaBatchFlow-1.32.6-Windows-x64-Standalone.zip']),
  ];

  const catalog = buildReleaseCatalog([releases]);

  assert.equal(catalog.latest.tag, 'v1.32.6');
  assert.deepEqual(catalog.catalog.map(item => item.version), ['1.32.6', '1.32.6-beta.10', '1.32.6-beta.2']);
  assert.equal(catalog.catalog[0].channel, 'stable');
  assert.equal(catalog.catalog[1].channel, 'preview');
  assert.deepEqual(catalog.catalog[2].targets[0].installations, ['standalone']);
});

test('release catalog keeps unavailable historical versions without offering them as candidates', () => {
  const previous = [{
    version: '0.9.0',
    channel: 'stable',
    targets: [{ ...windows, installations: ['installer', 'standalone'] }],
  }];
  const current = [{
    tag_name: 'v1.0.0',
    prerelease: false,
    published_at: '2026-12-01T00:00:00Z',
    draft: false,
    assets: [
      { name: 'MatroskaBatchFlow-1.0.0-Windows-x64-Setup.exe', state: 'uploaded', size: 10 },
      { name: 'MatroskaBatchFlow-1.0.0-Windows-x64-Standalone.zip', state: 'uploaded', size: 10 },
    ],
  }, {
    tag_name: 'v0.8.0',
    prerelease: false,
    published_at: '2026-10-01T00:00:00Z',
    draft: false,
    assets: [],
  }];
  const { catalog } = buildReleaseCatalog(current, previous);

  assert.deepEqual(catalog.map(release => release.version), ['1.0.0', '0.9.0', '0.8.0']);
  assert.deepEqual(catalog[1].targets[0].installations, []);
  assert.deepEqual(catalog[2].targets[0].installations, []);
});

test('a stable release with a hyphen in build metadata stays on the stable channel', () => {
  const version = '1.0.0+build-tag';
  const release = {
    tag_name: `v${version}`,
    prerelease: false,
    published_at: '2026-12-01T00:00:00Z',
    draft: false,
    assets: [
      { name: `MatroskaBatchFlow-${version}-Windows-x64-Setup.exe`, state: 'uploaded', size: 10 },
      { name: `MatroskaBatchFlow-${version}-Windows-x64-Standalone.zip`, state: 'uploaded', size: 10 },
    ],
  };

  assert.equal(buildReleaseCatalog([release]).catalog[0].channel, 'stable');
});

function publishedBuild(version, ...suffixes) {
  return {
    tag_name: `v${version}`,
    published_at: '2026-12-01T00:00:00Z',
    assets: suffixes.map(suffix => ({
      name: `MatroskaBatchFlow-${version.split('+')[0]}-Windows-x64-${suffix}`,
      state: 'uploaded',
      size: 10,
    })),
  };
}

test('equal-precedence tags use one deterministic release without combining its assets with other tags', () => {
  const published = [
    publishedBuild('1.1.0+build.2', 'Standalone.zip'),
    publishedBuild('1.1.0+build.1', 'Setup.exe'),
    publishedBuild('1.0.0+build.1', 'Setup.exe'),
    publishedBuild('1.0.0+build.2', 'Setup.exe', 'Standalone.zip'),
  ];

  const result = buildReleaseCatalog(published);
  assert.deepEqual(buildReleaseCatalog([...published].reverse()), result);
  assert.equal(result.latest.tag, 'v1.0.0+build.2');
  assert.deepEqual(result.catalog.map(release => release.version), ['1.1.0+build.1', '1.0.0+build.2']);
  assert.deepEqual(result.catalog[0].targets[0].installations, ['installer']);
  assert.deepEqual(mergeReleaseTags([], result.tags), [
    'v1.1.0+build.1', 'v1.1.0+build.2', 'v1.0.0+build.1', 'v1.0.0+build.2',
  ]);
});

test('tag-only mode selects the latest release without reading or writing catalog files', t => {
  const directory = mkdtempSync(join(tmpdir(), 'mbf-release-tag-'));
  t.after(() => rmSync(directory, { recursive: true }));
  const fixture = 'releases.json';
  writeFileSync(join(directory, fixture), JSON.stringify([publishedBuild('1.0.0', 'Setup.exe', 'Standalone.zip')]));
  const script = fileURLToPath(new URL('../scripts/update-release-catalog.mjs', import.meta.url));

  const output = execFileSync(process.execPath, [script, fixture, '--tag-only'], { cwd: directory, encoding: 'utf8' });
  assert.equal(output.trim(), 'v1.0.0');
  assert.deepEqual(readdirSync(directory), [fixture]);
});

test('release tag redirects remain for historical versions even if a release loses assets', () => {
  assert.deepEqual(
    mergeReleaseTags(['v1.0.0', 'v0.9.0'], ['v1.1.0', 'v1.0.0']),
    ['v1.1.0', 'v1.0.0', 'v0.9.0'],
  );
});

test('both feeds retain the complete version history and share the same revision', () => {
  const { updates, warnings } = buildFeeds(site, releases, [{ id, summary }]);

  assert.deepEqual(updates.releases, releases);
  assert.deepEqual(warnings.availableReleases, releases);
  assert.equal(updates.revision, warnings.revision);
  assert.equal(warnings.advisories[0].detailsUrl, `https://matroskabatchflow.com/advisories/${id}/`);
});

test('the regular update feed excludes Store targets while the advisory feed retains them', () => {
  const withStore = [{
    ...releases[0],
    targets: [
      ...releases[0].targets,
      {
        platform: 'windows',
        architecture: 'x64',
        framework: 'winappsdk',
        distribution: 'microsoftStore',
        installations: ['msix'],
      },
    ],
  }];
  const { updates, warnings } = buildFeeds(site, withStore, []);

  assert.equal(updates.releases[0].targets.length, 1);
  assert.equal(warnings.availableReleases[0].targets.length, 2);
});

test('withdrawals clear warnings without removing releases from either feed', () => {
  const withdrawn = { ...summary, withdrawn: true, withdrawnAt: '2026-12-10', withdrawalReason: 'False alarm' };
  const { updates, warnings } = buildFeeds(site, releases, [{ id, summary: withdrawn }]);

  assert.deepEqual(updates.releases, releases);
  assert.deepEqual(warnings, {
    schemaVersion: 1,
    revision: updates.revision,
    advisories: [],
    availableReleases: releases,
  });
});

test('an advisory correction changes the shared revision', () => {
  const initial = buildFeeds(site, releases, [{ id, summary }]);
  const corrected = buildFeeds(site, releases, [{ id, summary: { ...summary, message: 'New precautions' } }]);

  assert.deepEqual(corrected.updates.releases, initial.updates.releases);
  assert.notEqual(corrected.updates.revision, initial.updates.revision);
  assert.equal(corrected.updates.revision, corrected.warnings.revision);
});

test('the release and advisory feeds stay under the response size limit', () => {
  const { warnings } = buildFeeds(site, releases, [{ id, summary }]);
  warnings.advisories[0].message = '\u00e9'.repeat(2 * 1024 * 1024);

  assert.throws(() => feedResponse(warnings), /4 MiB/);
});
