// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import svelte from '@astrojs/svelte';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import remarkDirective from 'remark-directive';
import releaseTags from './src/config/releaseTags.json' with { type: 'json' };
import { remarkAsides } from './src/plugins/remark-asides.mjs';

// https://astro.build/config
export default defineConfig({
  site: 'https://matroskabatchflow.com',
  redirects: Object.fromEntries(releaseTags.map(tag => [
    `/releases/${tag.slice(1)}`,
    `https://github.com/TimGels/Matroska-Batch-Flow/releases/tag/${tag}`,
  ])),
  // Preserve whitespace between inline elements from earlier Astro versions.
  compressHTML: true,
  integrations: [
    svelte(),
    mdx(),
    sitemap({
      filter: (url) => !/^\/(advisories|updates)(\/|$)/.test(new URL(url).pathname),
    }),
  ],
  vite: {
    plugins: [tailwindcss()],
  },
  markdown: {
    processor: unified({
      remarkPlugins: [remarkDirective, remarkAsides],
    }),
  },
});