import { basename } from 'node:path';
import type { MarkdownInstance } from 'astro';
import { z } from 'astro/zod';

export const version = z.string().regex(/^(0|[1-9]\d{0,4})(\.(0|[1-9]\d{0,4})){2}$/);
const text = z.string().trim().min(1);
const target = z.strictObject({
  platform: z.enum(['windows', 'linux', 'macos']),
  architecture: z.enum(['x64', 'arm64']),
  framework: z.enum(['winappsdk', 'skia']),
  distribution: z.enum(['direct', 'microsoftStore']),
  installation: z.enum(['installer', 'standalone', 'msix', 'appImage', 'deb', 'dmg']),
});

export const release = target.extend({
  installation: target.shape.installation.optional(),
  version,
});

const affectedTarget = target.partial().refine((rule) => {
  if (Object.keys(rule).length === 0) return false;
  const { platform, distribution, framework, installation } = rule;
  if (distribution === 'microsoftStore' && installation && installation !== 'msix') return false;

  const windowsOnly = framework === 'winappsdk' || distribution === 'microsoftStore' || installation === 'msix';
  const linuxOnly = installation === 'appImage' || installation === 'deb';
  if (linuxOnly || installation === 'dmg') {
    return !windowsOnly && (!platform || platform === (linuxOnly ? 'linux' : 'macos'));
  }
  return !windowsOnly || !platform || platform === 'windows';
}, 'Specify at least one compatible target field, or omit affectedTargets for all builds.');

const names = {
  windows: 'Windows', linux: 'Linux', macos: 'macOS',
  x64: 'x64', arm64: 'ARM64',
  winappsdk: 'WinAppSDK', skia: 'Skia Desktop',
  direct: 'Direct download', microsoftStore: 'Microsoft Store',
  installer: 'Installer', standalone: 'Standalone ZIP', msix: 'MSIX',
  appImage: 'AppImage', deb: 'Debian package', dmg: 'DMG',
};

export function describeTarget(rule: z.infer<typeof affectedTarget>) {
  const fields = [rule.platform, rule.architecture, rule.framework, rule.distribution, rule.installation];
  return fields.flatMap(value => value ? [names[value]] : []).join(' / ');
}

function compareVersions(a: string, b: string) {
  return a.localeCompare(b, 'en', { numeric: true });
}

const fields = {
  affectedFrom: version,
  affectedBefore: version.optional(),
  fixedVersion: version.optional(),
  affectedTargets: z.array(affectedTarget).min(1).optional(),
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

  return { id, summary: summary.parse(article.frontmatter), Content: article.Content };
});
