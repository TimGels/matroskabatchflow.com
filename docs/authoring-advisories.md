# Authoring critical advisories

Reserve advisories for serious risks such as file corruption or data loss. One Markdown file supplies both the short warning in the app and the detailed article on the website.

## Choose a permanent ID

Add `src/content/advisories/MBF-YYYY-NNN.md`. The filename without `.md` is the advisory ID. For example, `MBF-2026-001.md` generates `/advisories/MBF-2026-001/`.

- Use uppercase `MBF` and the four-digit year of **first publication**. Start at `001` each year, then use `002`, `003` and so on. The build rejects malformed IDs and `000`.
- Never reuse a withdrawn ID. Before assigning the next number, check the year's published IDs, including deleted files. On a full checkout, run this from the repository root, replacing `2026` with the publication year:
  ```bash
  git log --name-only --format= --diff-filter=A -- 'src/content/advisories/MBF-2026-*.md'
  ```
- Keep versions, severity and component names out of the ID. Reference any CVE or GHSA separately in the article.

## Write the warning and article

Only the warning fields, ID and generated `detailsUrl` go into the app feed. Keep the frontmatter short and plain text. Write the full explanation below it.

```md
---
title: "Example: an audio track may be renamed unexpectedly"
message: "Renaming the second audio track can also change the first track's name."
affectedFrom: "1.2.0"
fixedVersion: "1.2.2"
precautions: "Leave Name off for audio tracks until you update."
---

## How to tell if you are affected

Explain the conditions that trigger this issue and how to check for them.

## If you already applied changes

Describe how to check the results, recover safely and avoid making the problem worse.
```

Use three-part numeric versions. `affectedFrom` is inclusive. The exclusive end is `affectedBefore` if provided, otherwise `fixedVersion`. If neither is known, the range stays open.

### Limit a warning to affected builds

Omit `affectedTargets` when the risk affects **all** builds in the version range. For an issue specific to the Windows installer, add this to the frontmatter:

```yaml
affectedTargets:
  - platform: windows
    installation: installer
```

Each entry must match **all** its fields. Separate entries are alternatives. For example, the following warns Linux ARM64 Skia users **or** Microsoft Store users:

```yaml
affectedTargets:
  - platform: linux
    architecture: arm64
    framework: skia
  - distribution: microsoftStore
```

Use these case-sensitive values. Leave irrelevant fields out rather than writing `all`, an empty object or an empty list.

| Field | Values |
| --- | --- |
| `platform` | `windows`, `linux`, `macos` |
| `architecture` | `x64`, `arm64` (the app binary, not the host CPU) |
| `framework` | `winappsdk`, `skia` |
| `distribution` | `direct`, `microsoftStore` |
| `installation` | `installer`, `standalone`, `msix`, `appImage`, `deb`, `dmg` |

These values describe targets, not a list of available downloads. Use `distribution: microsoftStore` for a Store-only issue, since a sideloaded package can also be `msix`. Unlabelled builds still get general warnings but not installation-specific ones. If the missing label makes an upgrade uncertain, the app withholds the recommendation.

## Publish, correct or withdraw

Run `npm test` and `npm run build` from the repository root. Check the article in `dist/advisories/<id>/index.html` and the summary in `dist/advisories/v1.json` before publishing. With no advisories, both `advisories` and `availableReleases` are empty.

Keep the original filename when correcting a notice, even in a later year. **A fix is not a withdrawal.** When a fix ships, add `fixedVersion` so older installations still receive the warning.

### Withdraw an advisory

If the warning itself is no longer valid, keep the Markdown file and original text. Add these three fields to the existing frontmatter:

```yaml
withdrawn: true
withdrawnAt: "2026-12-19"
withdrawalReason: "Further investigation confirmed that the issue was a false positive."
```

Use a quoted `YYYY-MM-DD` date and a nonempty explanation. Omit the date and reason for notices that are not withdrawn. The build rejects incomplete or contradictory withdrawal metadata.

After deployment, the permanent URL shows the withdrawal date and reason with the original notice collapsed. Check that the ID is absent from `dist/advisories/v1.json`. The app clears the warning after its next successful refresh. Offline users may still see the cached warning until then. Never delete the file or reuse the ID.

The site excludes `/advisories/` and `/updates/` from the sitemap, disallows both in `robots.txt` and marks articles `noindex, nofollow`. These requests are **not access controls**. Pages, feeds and repository files are public, so do not include private data.

## Check both feeds

The site generates two independent JSON files from the same articles and approved releases. Do not edit either output by hand. Both have `schemaVersion: 1` and the same `revision`, a digest of the published data. Compare revisions for equality when checking a deployment, not to determine which is newer. Clients need only one feed per feature.

- `/advisories/v1.json` serves every distribution. `advisories` contains all non-withdrawn summaries, including fixed issues. When there are warnings, `availableReleases` lists the direct build and confirmed Store builds. These are candidates, not recommendations. The app checks each newer compatible candidate against **all** active advisories for the user's installation method. No advisory IDs link to a release. The first version to fix one issue may introduce another, so do not hardcode upgrade recommendations in the article.
- `/updates/v1.json` serves regular direct updates only. `releases` includes the GitHub publication time and explicit `stable` or `preview` channel. It excludes Store builds, advisory text and affected downloads. The installer and ZIP normally share one entry. If a risk affects just one, only the unaffected method is listed with its `installation` field. If both are affected, `releases` is empty.

Both feeds have a 256 KiB limit each. Keep each v1 shape compatible with its readers. Publish incompatible changes at a new versioned URL alongside the existing one.

## Confirm update availability

- **GitHub:** Review the website version PR after both Windows downloads are available. **View update** opens `/releases/<version>` without the `v` prefix. Astro redirects each tag in [releaseTags.json](../src/config/releaseTags.json) to the exact release. The workflow retains older tags. To move downloads, change the destination in [astro.config.mjs](../astro.config.mjs) and keep the public URLs stable.
- **Microsoft Store:** List only versions confirmed available in the Store in [storeVersions.json](../src/config/storeVersions.json), for example `["1.2.3"]`. Never infer Store availability from GitHub. Remove unavailable versions.
