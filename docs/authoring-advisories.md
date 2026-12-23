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

Use SemVer 2.0.0 strings, including prerelease identifiers where applicable (for example, `1.32.6-beta.1`). Do not include the Git tag's leading `v`. `affectedFrom` is inclusive. The exclusive end is `affectedBefore` if provided, otherwise `fixedVersion`. If neither is known, the range stays open.

For advisory and release versions, each of `major`, `minor` and `patch` must be at most `2147483647` so the app can read the feed. This limit does not apply to prerelease identifiers or build metadata.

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
| `platform` | `windows`, `linux` |
| `architecture` | `x64`, `arm64` (the app binary, not the host CPU) |
| `framework` | `winappsdk`, `skia` |
| `distribution` | `direct`, `microsoftStore` |
| `installation` | `installer`, `standalone`, `msix`, `appImage`, `deb` |

These values describe targets, not a list of available downloads. Add a value only once that build is published. Use `distribution: microsoftStore` for a Store-only issue, since a sideloaded package can also be `msix`. Unlabelled builds still get general warnings but not installation-specific ones. If the missing label makes an upgrade uncertain, the app withholds the recommendation.

## Publish, correct or withdraw

Run `npm test` and `npm run build` from the repository root. Check the article in `dist/advisories/<id>/index.html` and the feed in `dist/advisories/v1.json` before publishing. With no advisories, `advisories` is empty while `availableReleases` still contains the release history.

If advisory frontmatter fails validation, the build error names the Markdown file and reports the validation details.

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

The site generates two independent JSON files from the same articles and complete release catalog. The catalog in [releaseCatalog.json](../src/config/releaseCatalog.json) is updated by the release workflow and retains every observed release version. Do not prune old versions: clients use the history both to recommend an update and to show which versions are newer than the installed build. A target with an empty `installations` array is history-only because no supported download remains, and clients must not recommend it. Add other targets to the catalog as they become available.

Both feeds have `schemaVersion: 1` and the same `revision`, a digest of the published data. Compare revisions for equality when checking a deployment, not to determine which is newer. Release entries are grouped by SemVer version. Each release has exactly one `stable` or `preview` channel and one or more targets. Targets contain their platform, architecture, framework, distribution, available installation methods and optional publication time. The installation list is empty only for history-only targets. SemVer prereleases must use the `preview` channel.

The grouped `v1` format is the first format read by a shipped app. App v0.15.0 and earlier do not fetch these feeds. Coordinate publication with the grouped reader in [the app PR](https://github.com/TimGels/Matroska-Batch-Flow/pull/155).

- `/advisories/v1.json` serves every distribution. `advisories` contains all non-withdrawn summaries, including fixed issues. `availableReleases` contains the complete release catalog, including confirmed Store targets, even when `advisories` is empty. These are candidates, not recommendations. The app selects the newest compatible candidate that is not affected by any active advisory for the user's installation method. No advisory IDs link to a release. The first version to fix one issue may introduce another, so do not hardcode upgrade recommendations in the article.
- `/updates/v1.json` serves every direct release version in `releases`, with Store targets excluded. It excludes advisory text. The installer and standalone ZIP are grouped under one target when both are available.

Both feeds have a 4 MiB limit each. Keep each v1 shape compatible with its readers. Publish incompatible changes at a new versioned URL alongside the existing one.

### Keep older apps safe

Released apps keep reading `v1` long after the feed changes, so every change must fail toward **more** warnings, never fewer:

- Apps ignore fields they do not know, at every level. A new field inside an `affectedTargets` entry is dropped by older apps, which then warn more builds than intended. That is safe. Never add a field that should **remove** a warning, such as an exclusion list.
- Apps skip releases on channels other than `stable` and `preview`, so a new channel never reaches older apps.
- If a new condition cannot simply be dropped, name it in the advisory's `requires` list, for example `requires: [someCondition]`. Apps that do not know the name warn every build in the version range and stop recommending updates until the advisory is withdrawn. No requirement names exist yet. Add one only together with the app change that supports it.
- Apps still reject the whole feed for a wrong `schemaVersion`, invalid versions or IDs, malformed values and text over the length limits. They then keep their previous warnings.
- Never move warnings out of `advisories` in `v1`. For a full redesign, publish a new versioned URL alongside the existing one.

## Confirm update availability

- **GitHub:** Review the website version PR after the Windows assets are available. **View update** opens `/releases/<version>` without the `v` prefix. Astro redirects each tag in [releaseTags.json](../src/config/releaseTags.json) to the exact release. The workflow retains older tags and rebuilds the complete catalog. To move downloads, change the destination in [astro.config.mjs](../astro.config.mjs) and keep the public URLs stable.
- **Equal-precedence tags:** When tags differ only by SemVer build metadata, the catalog uses the one with the most supported downloads, breaking ties by ordinal tag order. Downloads are never combined across tags because each redirect opens a single GitHub release. All tags keep their redirects.
- **Microsoft Store:** List only versions confirmed available in the Store in [storeVersions.json](../src/config/storeVersions.json), for example `["1.2.3"]`. Never infer Store availability from GitHub. Remove unavailable versions.
