import { createHash } from 'node:crypto';
import type { Advisory, VersionedRelease } from './advisories';
import { compareVersions } from './semver.mjs';

export { compareVersions } from './semver.mjs';

export function buildFeeds(site: URL, releases: VersionedRelease[], articles: Advisory[]) {
  const advisories = articles
    .filter(({ summary }) => !summary.withdrawn)
    .map(({ id, summary: { withdrawn, ...fields } }) => ({
      id, ...fields, detailsUrl: new URL(`/advisories/${id}/`, site).href,
    }));

  const directReleases = releases.flatMap(release => {
    const targets = release.targets.filter(target => target.distribution === 'direct');
    return targets.length > 0 ? [{ ...release, targets }] : [];
  });
  const revision = createHash('sha256')
    .update(JSON.stringify({ releases: directReleases, availableReleases: releases, advisories }))
    .digest('hex');
  return {
    updates: { schemaVersion: 1, revision, releases: directReleases },
    warnings: { schemaVersion: 1, revision, advisories, availableReleases: releases },
  };
}

export function feedResponse(feed: ReturnType<typeof buildFeeds>['updates' | 'warnings']) {
  const json = JSON.stringify(feed);
  if (new TextEncoder().encode(json).length > 4 * 1024 * 1024) {
    throw new Error('The release or advisory feed exceeds the 4 MiB client limit.');
  }
  return new Response(json, { headers: { 'Content-Type': 'application/json' } });
}
