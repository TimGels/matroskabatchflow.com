import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { advisories, release } from '../../config/advisories';
import storeVersions from '../../config/storeVersions.json';
import { latestVersion } from '../../config/version';

export const GET: APIRoute = ({ site }) => {
  const windows = { platform: 'windows', architecture: 'x64', framework: 'winappsdk' };
  const manifest = {
    schemaVersion: 1,
    releases: z.array(release).parse([
      // Installer and standalone are published together and share one release page.
      { ...windows, distribution: 'direct', version: latestVersion.replace(/^v/, '') },
      ...storeVersions.map(version => ({ ...windows, distribution: 'microsoftStore', installation: 'msix', version })),
    ]),
    advisories: advisories
      .filter(({ summary }) => !summary.withdrawn)
      .map(({ id, summary: { withdrawn, ...fields } }) => ({
        id,
        ...fields,
        detailsUrl: new URL(`/advisories/${id}/`, site).href,
      })),
  };

  const json = JSON.stringify(manifest);
  if (new TextEncoder().encode(json).length > 256 * 1024) {
    throw new Error('The update manifest exceeds the 256 KiB client limit.');
  }
  return new Response(json, { headers: { 'Content-Type': 'application/json' } });
};
