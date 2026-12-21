import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compareVersions, isSemVer } from '../src/config/semver.mjs';

/**
 * @param {Array<Record<string, any>>} pages
 */
export function buildReleaseCatalog(pages, previousCatalog = []) {
  const published = pages.flat(Infinity)
    .filter(release => !release.draft && typeof release.tag_name === 'string' && release.tag_name.startsWith('v'))
    .flatMap(release => {
      const version = release.tag_name.slice(1);
      if (!isSemVer(version)) return [];

      const assets = new Set(release.assets
        .filter(asset => asset.state === 'uploaded' && asset.size > 0)
        .map(asset => asset.name));
      const hasAsset = suffix => [version, version.split('+', 1)[0]].some(
        assetVersion => assets.has(`MatroskaBatchFlow-${assetVersion}-Windows-x64-${suffix}`));
      const installations = [];
      if (hasAsset('Setup.exe')) installations.push('installer');
      if (hasAsset('Standalone.zip') || hasAsset('WinAppSDK.zip')) {
        installations.push('standalone');
      }
      if (!release.published_at) return [];

      const channel = release.prerelease || version.split('+', 1)[0].includes('-') ? 'preview' : 'stable';
      return [{
        version,
        channel,
        targets: [{
          platform: 'windows',
          architecture: 'x64',
          framework: 'winappsdk',
          distribution: 'direct',
          installations,
          publishedAt: release.published_at,
        }],
        tag: release.tag_name,
        hasCompleteDirectAssets: installations.includes('installer') && installations.includes('standalone'),
      }];
    })
    .sort((left, right) => compareVersions(right.version, left.version)
      || right.targets[0].installations.length - left.targets[0].installations.length
      || compareTags(left.tag, right.tag));

  // A redirect opens one tag's release page, so never combine assets from equivalent tags.
  const releases = published.filter((release, index) =>
    index === 0 || compareVersions(release.version, published[index - 1].version) !== 0);

  const latest = releases.find(release => release.hasCompleteDirectAssets);
  if (!latest) {
    throw new Error('No eligible release or complete Windows x64 downloads were found.');
  }

  const history = previousCatalog
    .filter(previous => !releases.some(release => compareVersions(release.version, previous.version) === 0))
    .map(previous => ({
      ...previous,
      targets: previous.targets.map(target => ({ ...target, installations: [] })),
    }));
  const catalog = [...releases, ...history]
    .sort((left, right) => compareVersions(right.version, left.version));

  return {
    latest,
    catalog: catalog.map(({ tag, hasCompleteDirectAssets, ...release }) => release),
    tags: published.map(release => release.tag),
  };
}

/**
 * @param {string[]} existingTags
 * @param {string[]} catalogTags
 */
export function mergeReleaseTags(existingTags, catalogTags) {
  const tags = [...new Set([...existingTags, ...catalogTags])];
  if (tags.some(tag => !tag.startsWith('v') || !isSemVer(tag.slice(1)))) {
    throw new Error('Release tags must use a v-prefixed SemVer version.');
  }
  return tags.sort((left, right) => compareVersions(right.slice(1), left.slice(1)) || compareTags(left, right));
}

function compareTags(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

function updateFiles(pages) {
  const existingCatalog = JSON.parse(readFileSync('src/config/releaseCatalog.json', 'utf8'));
  const { latest, catalog, tags } = buildReleaseCatalog(pages, existingCatalog);
  const existingTags = JSON.parse(readFileSync('src/config/releaseTags.json', 'utf8'));
  const retainedTags = mergeReleaseTags(existingTags, tags);
  writeFileSync('src/config/releaseCatalog.json', `${JSON.stringify(catalog, null, 2)}\n`);
  writeFileSync('src/config/releaseTags.json', `${JSON.stringify(retainedTags, null, 2)}\n`);
  writeFileSync('src/config/version.ts', [
    '/** Updated automatically by the update-version GitHub Actions workflow. */',
    `export const latestVersion = '${latest.tag}';`,
    `export const releaseChannel = '${latest.channel}';`,
    `export const publishedAt = '${latest.targets[0].publishedAt}';`,
    '',
  ].join('\n'));
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const [, , releasesFile, mode] = process.argv;
  if (!releasesFile) {
    throw new Error('Pass the GitHub releases JSON file path.');
  }
  const pages = JSON.parse(readFileSync(releasesFile, 'utf8'));
  if (mode === '--tag-only') {
    const { latest } = buildReleaseCatalog(pages);
    console.log(latest.tag);
  } else if (mode === undefined) {
    updateFiles(pages);
  } else {
    throw new Error(`Unknown mode "${mode}".`);
  }
}
