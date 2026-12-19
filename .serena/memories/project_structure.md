# Project Structure

```
astro.config.mjs          # Astro config: site URL, integrations (svelte, mdx, sitemap), Tailwind via Vite, remark plugins
package.json               # Dependencies and scripts
svelte.config.js           # Svelte preprocessor config (vitePreprocess)
tsconfig.json              # Extends astro/tsconfigs/strict

public/
├── CNAME                  # Custom domain for GitHub Pages
├── robots.txt
└── images/
    └── og-banner.png      # Open Graph banner image

src/
├── content.config.ts      # Astro Content Collections: docs collection with title, description, order fields
├── assets/
│   └── screenshots/       # App screenshots as <Page>-Light.png / <Page>-Dark.png pairs; components show the one matching the site theme with dark:hidden / hidden dark:block
├── components/
│   ├── Carousel.svelte    # Image carousel (Svelte island)
│   ├── Download.astro     # Download section
│   ├── Features.astro     # Features section
│   ├── Footer.astro       # Footer
│   ├── Header.astro       # Sticky header with nav links
│   ├── Hero.astro         # Hero section with logo, tagline, CTA
│   ├── MobileMenu.svelte  # Mobile hamburger menu (Svelte island)
│   ├── Screenshots.astro  # Screenshots section
│   ├── Showcase.astro     # Showcase section
│   ├── Sponsors.astro     # Sponsors section
│   └── ThemeToggle.svelte # Light/dark theme toggle (Svelte island)
├── config/
│   ├── advisories.ts      # Validate Markdown summaries, target rules, release fields and permanent MBF-YYYY-NNN IDs
│   ├── releaseFeeds.ts    # Generate two independent feeds with the same revision, 256 KiB limit each
│   ├── storeVersions.json # Manually confirmed Store versions
│   ├── releaseTags.json   # Retained tags for static /releases/<version> redirects
│   └── version.ts         # Direct release tag, channel and publication time (auto-updated by GitHub Actions)
├── content/
│   ├── advisories/        # Optional Markdown articles, separate from indexed docs
│   └── docs/              # Documentation Markdown files with frontmatter (title, description, order)
│       ├── faq.md
│       ├── getting-started.md
│       ├── settings.md
│       └── user-guide.md
├── layouts/
│   ├── BaseLayout.astro   # Root layout: SEO, Open Graph, JSON-LD, theme init script
│   └── DocsLayout.astro   # Docs layout: sidebar nav + content area
├── pages/
│   ├── advisories/[id].astro # Permanent noindex article, including withdrawal notice and archived text
│   ├── advisories/v1.json.ts # Active and fixed warnings plus available direct and confirmed Store releases
│   ├── index.astro        # Landing page
│   ├── sponsor.astro      # Sponsor page
│   ├── updates/v1.json.ts # Regular direct updates, excluding affected installation methods
│   └── docs/
│       └── [slug].astro   # Dynamic docs route
├── plugins/
│   └── remark-asides.mjs  # Custom remark plugin for :::note/tip/caution/danger asides
└── styles/
    └── global.css         # Tailwind v4 imports, custom theme colors, prose styles, aside styles
```
