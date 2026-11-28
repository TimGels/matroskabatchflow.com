---
title: Getting Started
description: Choose a Windows download, get Matroska Batch Flow running, and keep it up to date.
order: 1
---

## Prerequisites

The Windows releases are built for Windows 11 (x64). Both downloads include the runtimes and media tools the app needs. You don't need to install .NET or MKVToolNix separately. To use your own copy of `mkvpropedit`, see [Settings](/docs/settings#mkvpropedit).

## Download

Open [GitHub Releases](https://github.com/TimGels/Matroska-Batch-Flow/releases), choose a release, and expand **Assets**. Look for the Windows x64 app download, not GitHub's **Source code** archives.

| Download | Choose it if… |
| --- | --- |
| **Installer** — `MatroskaBatchFlow-<version>-Windows-x64-Setup.exe`, when available | You want to launch the app from Start and uninstall it through Windows Settings. |
| **Standalone (no installer)** — `MatroskaBatchFlow-<version>-Windows-x64-Standalone.zip` | You want to extract the app to a folder and run it without installing it. |

### Installation Steps

**Installer:** Run the setup executable and choose an installation folder. Setup installs for your Windows user without administrator access. Leave **Launch Matroska Batch Flow** checked and select **Finish** to open the app, or open it later from Start.

**Standalone:** Extract the **whole ZIP** to a folder of your choice, then open `MatroskaBatchFlow.exe` from that folder. Keep the executable alongside the extracted files.

## Updating

- **If you used the installer:** Close the app, run the new installer, and select **Update**. Setup uses the same installation folder.
- **If you used the standalone ZIP:** Close the app and extract the new ZIP into a fresh folder. Open the executable from that folder.

Both downloads use the same settings, batch history, and logs for your Windows user in `%LOCALAPPDATA%\MatroskaBatchFlow`. You don't need to copy these files when updating or switching between downloads. Copying a standalone folder to another PC does **not** take these settings with it.

## Uninstalling

For an installed copy, open **Windows Settings → Apps → Installed apps → Matroska Batch Flow → Uninstall**. For a standalone copy, close the app and delete its extracted folder. Either way, your local app data is kept by default.

:::caution
Select **Also delete local app data** on the installer's **Uninstall options** page only if you want to permanently remove the shared settings, batch history, and logs. Any standalone copies you keep use that data too. **Cancel** leaves the app and its data in place.
:::

## Next Steps

Once Matroska Batch Flow is running, head over to the [User Guide](/docs/user-guide) to learn the basic workflow.
