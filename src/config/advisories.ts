import { basename } from 'node:path';
import type { MarkdownInstance } from 'astro';
import { z } from 'astro/zod';
import { buildFeeds, compareVersions } from './releaseFeeds';
import { isSemVer } from './semver.mjs';
import releaseCatalogSource from './releaseCatalog.json';
import storeVersions from './storeVersions.json';
import { latestVersion, publishedAt, releaseChannel } from './version';

export const version = z.string().refine(isSemVer, 'Use a valid SemVer 2.0.0 version with major, minor and patch each at most 2147483647.');
const text = z.string().trim().min(1);
const target = z.strictObject({
  platform: z.enum(['windows', 'linux']),
  architecture: z.enum(['x64', 'arm64']),
  framework: z.enum(['winappsdk', 'skia']),
  distribution: z.enum(['direct', 'microsoftStore']),
  installation: z.enum(['installer', 'standalone', 'msix', 'appImage', 'deb']),
});

const releaseTarget = z.strictObject({
  platform: target.shape.platform,
  architecture: target.shape.architecture,
  framework: target.shape.framework,
  distribution: target.shape.distribution,
  installations: z.array(target.shape.installation),
  publishedAt: z.iso.datetime().refine(value => value.endsWith('Z'), 'Publication time must be UTC.').optional(),
}).refine(({ platform, distribution, installations }) => {
  if (distribution === 'microsoftStore') return installations.every(installation => installation === 'msix');
  if (platform === 'windows') return installations.every(installation => ['installer', 'standalone', 'msix'].includes(installation));
  return installations.every(installation => ['appImage', 'deb'].includes(installation));
}, 'Installation methods must be valid for the release target.');

const versionedRelease = z.strictObject({
  version,
  channel: z.enum(['stable', 'preview']),
  targets: z.array(releaseTarget).min(1),
}).refine(({ version: releaseVersion, channel }) => {
  return !releaseVersion.split('+', 1)[0].includes('-') || channel === 'preview';
}, 'SemVer prereleases must use the preview channel.');

const releaseCatalog = z.array(versionedRelease).superRefine((releases, context) => {
  for (let index = 0; index < releases.length; index++) {
    const release = releases[index];
    if (releases.slice(0, index).some(previous => compareVersions(previous.version, release.version) === 0)) {
      context.addIssue({ code: 'custom', message: `Duplicate release version "${release.version}".`, path: [index, 'version'] });
    }

    const seenTargets = new Set<string>();
    for (const [targetIndex, target] of release.targets.entries()) {
      const targetKey = [target.platform, target.architecture, target.framework, target.distribution].join('/');
      if (seenTargets.has(targetKey)) {
        context.addIssue({
          code: 'custom',
          message: `Duplicate target for version "${release.version}".`,
          path: [index, 'targets', targetIndex],
        });
      }
      seenTargets.add(targetKey);
      const seenInstallations = new Set<string>();
      for (const installation of target.installations) {
        if (seenInstallations.has(installation)) {
          context.addIssue({
            code: 'custom',
            message: `Duplicate target installation "${installation}" for version "${release.version}".`,
            path: [index, 'targets', targetIndex, 'installations'],
          });
        }
        seenInstallations.add(installation);
      }
    }
  }
});

export type VersionedRelease = z.infer<typeof versionedRelease>;

const affectedTarget = target.partial().refine((rule) => {
  if (Object.keys(rule).length === 0) return false;
  const { platform, distribution, framework, installation } = rule;
  if (distribution === 'microsoftStore' && installation && installation !== 'msix') return false;

  const windowsOnly = framework === 'winappsdk' || distribution === 'microsoftStore' || installation === 'msix';
  const linuxOnly = installation === 'appImage' || installation === 'deb';
  if (linuxOnly) {
    return !windowsOnly && (!platform || platform === 'linux');
  }
  return !windowsOnly || !platform || platform === 'windows';
}, 'Specify at least one compatible target field, or omit affectedTargets for all builds.');

const names = {
  windows: 'Windows', linux: 'Linux',
  x64: 'x64', arm64: 'ARM64',
  winappsdk: 'WinAppSDK', skia: 'Skia Desktop',
  direct: 'Direct download', microsoftStore: 'Microsoft Store',
  installer: 'Installer', standalone: 'Standalone ZIP', msix: 'MSIX',
  appImage: 'AppImage', deb: 'Debian package',
};

export function describeTarget(rule: z.infer<typeof affectedTarget>) {
  const fields = [rule.platform, rule.architecture, rule.framework, rule.distribution, rule.installation];
  return fields.flatMap(value => value ? [names[value]] : []).join(' / ');
}

const fields = {
  affectedFrom: version,
  affectedBefore: version.optional(),
  fixedVersion: version.optional(),
  affectedTargets: z.array(affectedTarget).min(1).optional(),
  // Feed features older apps cannot evaluate. Those apps warn the whole version range instead.
  requires: z.array(z.string().regex(/^[A-Za-z][A-Za-z0-9]{0,31}$/, 'Use a camelCase identifier.')).min(1).optional(),
  title: text.max(160),
  message: text.max(2000),
  precautions: text.max(2000).optional(),
};
const summary = z.discriminatedUnion('withdrawn', [
  z.strictObject({ ...fields, withdrawn: z.literal(false).optional() }),
  z.strictObject({
    ...fields,
    withdrawn: z.literal(true),
    withdrawnAt: z.iso.date(),
    withdrawalReason: text,
  }),
]).refine(({ affectedFrom, affectedBefore, fixedVersion }) => {
  const exclusiveEnd = affectedBefore ?? fixedVersion;
  if (!exclusiveEnd) return true;
  if (compareVersions(affectedFrom, exclusiveEnd) >= 0) return false;
  if (fixedVersion && compareVersions(fixedVersion, exclusiveEnd) < 0) return false;
  return true;
}, 'Invalid affected version range or fix');

// Unlike a missing docs collection, an empty advisory directory is the normal case.
const articles = import.meta.glob<MarkdownInstance<Record<string, unknown>>>(
  '../content/advisories/*.md', { eager: true },
);

export const advisories = Object.entries(articles).map(([path, article]) => {
  const id = basename(path, '.md');
  if (!/^MBF-[1-9]\d{3}-\d{3}$/.test(id) || id.endsWith('-000')) {
    throw new Error(`Invalid advisory filename "${id}.md". Expected MBF-YYYY-NNN.md with a sequence from 001 to 999.`);
  }
  if (!article.rawContent().trim()) {
    throw new Error(`Advisory ${id} needs a detailed explanation below the frontmatter.`);
  }

  const parsed = summary.safeParse(article.frontmatter);
  if (!parsed.success) {
    throw new Error(`Invalid frontmatter in advisory "${id}.md": ${parsed.error.message}`);
  }

  return { id, summary: parsed.data, Content: article.Content };
});

export type Advisory = Pick<(typeof advisories)[number], 'id' | 'summary'>;

export function getFeeds(site: URL | undefined) {
  if (!site) throw new Error('A site URL is required to publish advisory links.');
  const releases = releaseCatalog.parse(releaseCatalogSource).map(release => ({
    ...release,
    targets: release.targets.map(target => ({ ...target, installations: [...target.installations] })),
  }));
  for (const storeVersion of storeVersions.map(storeVersion => version.parse(storeVersion))) {
    const release = releases.find(candidate => compareVersions(candidate.version, storeVersion) === 0);
    if (!release) {
      throw new Error(`Store version "${storeVersion}" is missing from the release catalog.`);
    }

    release.targets.push({
      platform: 'windows',
      architecture: 'x64',
      framework: 'winappsdk',
      distribution: 'microsoftStore',
      installations: ['msix'],
    });
  }

  const directVersion = latestVersion.replace(/^v/, '');
  const latest = releases.find(release => release.version === directVersion);
  if (!latest || latest.channel !== releaseChannel || !latest.targets.some(target => target.publishedAt === publishedAt)) {
    throw new Error('The latest release metadata does not match the release catalog.');
  }

  return buildFeeds(site, releases, advisories);
}
