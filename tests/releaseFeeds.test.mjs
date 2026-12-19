import assert from 'node:assert/strict';
import test from 'node:test';
import { buildFeeds, feedResponse } from '../src/config/releaseFeeds.ts';

const site = new URL('https://matroskabatchflow.com/');
const windows = { platform: 'windows', architecture: 'x64', framework: 'winappsdk' };
const direct = {
  ...windows, distribution: 'direct', version: '1.2.3', channel: 'preview', publishedAt: '2026-12-01T00:00:00Z',
};
const store = { ...windows, distribution: 'microsoftStore', installation: 'msix', version: '1.2.2' };
const id = 'MBF-2026-001';
const summary = { title: 'Risk', message: 'Avoid editing', affectedFrom: '1.2.0' };

test('withdrawals clear warnings without exposing Store versions or advisory text in regular updates', () => {
  const withdrawn = { ...summary, withdrawn: true, withdrawnAt: '2026-12-10', withdrawalReason: 'False alarm' };
  const { updates, warnings } = buildFeeds(site, direct, [store], [{ id, summary: withdrawn }]);
  assert.deepEqual(updates, { schemaVersion: 1, revision: warnings.revision, releases: [direct] });
  assert.deepEqual(warnings, { schemaVersion: 1, revision: updates.revision, advisories: [], availableReleases: [] });
});

test('a correction changes the shared revision even when the release catalogue is unchanged', () => {
  const initial = buildFeeds(site, direct, [], [{ id, summary }]);
  const corrected = buildFeeds(site, direct, [], [{ id, summary: { ...summary, message: 'New precautions' } }]);
  assert.deepEqual(corrected.updates.releases, initial.updates.releases);
  assert.notEqual(corrected.updates.revision, initial.updates.revision);
  assert.equal(corrected.updates.revision, corrected.warnings.revision);
});

test('a fix can be affected by a different advisory, including one specific to the ZIP', () => {
  const fixed = { id, summary: { ...summary, fixedVersion: '1.2.3' } };
  const zip = {
    id: 'MBF-2026-002',
    summary: { ...summary, affectedFrom: '1.2.3', affectedTargets: [
      { platform: 'linux' }, { installation: 'standalone', distribution: 'direct' },
    ] },
  };
  const before = buildFeeds(site, direct, [], [fixed]);
  assert.deepEqual(before.updates.releases, [direct]);
  assert.equal(before.warnings.availableReleases.length, 1);
  const { updates, warnings } = buildFeeds(site, direct, [store], [fixed, zip]);
  assert.notEqual(updates.revision, before.updates.revision);
  assert.equal(updates.revision, warnings.revision);
  assert.deepEqual(updates.releases, [{ ...direct, installation: 'installer' }]);
  assert.deepEqual(warnings.availableReleases, [
    { ...windows, distribution: 'direct', version: '1.2.3', channel: 'preview' }, store,
  ]);
  assert.equal(warnings.advisories[0].detailsUrl, `https://matroskabatchflow.com/advisories/${id}/`);
});

test('an open risk suppresses both downloads, but not the warning, and respects the byte limit', () => {
  const { updates, warnings } = buildFeeds(site, direct, [], [{ id, summary }]);
  assert.deepEqual(updates.releases, []);
  assert.equal(warnings.advisories.length, 1);
  warnings.advisories[0].message = '\u00e9'.repeat(128 * 1024);
  assert.throws(() => feedResponse(warnings), /256 KiB/);
});
