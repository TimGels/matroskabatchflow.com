import { createHash } from 'node:crypto';
import type { Advisory, DirectRelease, Release } from './advisories';

export function compareVersions(a: string, b: string) {
  return a.localeCompare(b, 'en', { numeric: true });
}

function affects(risk: Advisory['summary'], release: Release) {
  if (compareVersions(release.version, risk.affectedFrom) < 0) return false;
  const end = risk.affectedBefore ?? risk.fixedVersion;
  if (end && compareVersions(release.version, end) >= 0) return false;
  return !risk.affectedTargets || risk.affectedTargets.some(rule =>
    (!rule.platform || rule.platform === release.platform) &&
    (!rule.architecture || rule.architecture === release.architecture) &&
    (!rule.framework || rule.framework === release.framework) &&
    (!rule.distribution || rule.distribution === release.distribution) &&
    (!rule.installation || rule.installation === release.installation));
}

export function buildFeeds(site: URL, direct: DirectRelease, store: Release[], articles: Advisory[]) {
  const advisories = articles
    .filter(({ summary }) => !summary.withdrawn)
    .map(({ id, summary: { withdrawn, ...fields } }) => ({
      id, ...fields, detailsUrl: new URL(`/advisories/${id}/`, site).href,
    }));

  // The installer and ZIP share a release page, but a risk can affect just one download.
  const methods = ['installer', 'standalone'] as const;
  const eligible = methods.filter(installation =>
    !advisories.some(risk => affects(risk, { ...direct, installation })));
  const releases = eligible.length === methods.length
    ? [direct]
    : eligible.map(installation => ({ ...direct, installation }));

  // Availability is not a recommendation. The app checks every risk against the user's package.
  const { publishedAt, ...candidate } = direct;
  const availableReleases = advisories.length ? [candidate, ...store] : [];
  const revision = createHash('sha256')
    .update(JSON.stringify({ releases, advisories, availableReleases }))
    .digest('hex');
  return {
    updates: { schemaVersion: 1, revision, releases },
    warnings: { schemaVersion: 1, revision, advisories, availableReleases },
  };
}

export function feedResponse(feed: ReturnType<typeof buildFeeds>['updates' | 'warnings']) {
  const json = JSON.stringify(feed);
  if (new TextEncoder().encode(json).length > 256 * 1024) {
    throw new Error('The release or advisory feed exceeds the 256 KiB client limit.');
  }
  return new Response(json, { headers: { 'Content-Type': 'application/json' } });
}
