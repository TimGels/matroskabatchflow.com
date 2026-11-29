---
title: Getting Started
description: Get Matroska Batch Flow running and keep it up to date.
order: 1
---

## Prerequisites

The Windows releases are built for Windows 11 (x64). Every download option includes the runtimes and media tools the app needs. You don't need to install .NET or MKVToolNix separately. To use your own copy of `mkvpropedit`, see [Settings](/docs/settings#mkvpropedit).

## Download

Get Matroska Batch Flow from the [Microsoft Store](https://apps.microsoft.com/detail/9N7D1LQR2WP2), or download it from [GitHub Releases](https://github.com/TimGels/Matroska-Batch-Flow/releases). On GitHub, choose a release and expand **Assets**. Look for the Windows x64 app download, not GitHub's **Source code** archives.

| Download | Choose it if… |
| --- | --- |
| **Microsoft Store** | You want the Store to install and update the app for you. |
| **Installer** — `MatroskaBatchFlow-<version>-Windows-x64-Setup.exe` | You want to launch the app from Start, update it by running the new installer, and uninstall it through Windows Settings. |
| **Standalone (no installer)** — `MatroskaBatchFlow-<version>-Windows-x64-Standalone.zip` | You want to extract the app to a folder and run it without installing it. |

### Installation Steps

**Installer:** Run the installer and choose an installation folder. Setup installs the app for the current user only.

**Standalone:** Extract the **whole ZIP** to a folder of your choice, then open `MatroskaBatchFlow.exe` from that folder.

## Updating

- **If you used the installer:** Close the app, run the new installer, and select **Update**. Setup uses the same installation folder.
- **If you used the standalone ZIP:** Close the app and extract the new ZIP into a fresh folder. Open the executable from that folder.

The installer and standalone ZIP store your local app data in `%LOCALAPPDATA%\MatroskaBatchFlow`. You don't need to copy anything when switching to a new version. The Microsoft Store version keeps its own settings and batch history in `%LOCALAPPDATA%\Packages\22674TimGels.MatroskaBatchFlow_4farb5ymeymt0\LocalState`, so they don't carry over between the Store version and the GitHub downloads.

## Uninstalling

- **If you used the installer:** Open **Settings → Apps → Installed apps** in Windows. Find **Matroska Batch Flow** and choose **Uninstall**.
- **If you used the standalone ZIP:** Close the app and delete the extracted app folder.

Both methods keep your local app data by default.

:::caution
If you check **Also delete local app data** when uninstalling the installer version, the uninstaller permanently deletes `%LOCALAPPDATA%\MatroskaBatchFlow`. Keep in mind that standalone copies also use this folder. The Microsoft Store version doesn't use it.
:::

## Next Steps

Once Matroska Batch Flow is running, head over to the [User Guide](/docs/user-guide) to learn the basic workflow.
