---
title: Settings
description: Explanation of all Matroska Batch Flow settings, including mkvpropedit path, validation, theme, and more.
order: 3
---

## Accessing Settings

Open the Settings page by clicking the gear icon in the top-right corner of the application. Changes are saved automatically and persist between sessions.

- [Mkvpropedit](#mkvpropedit) - Configure the mkvpropedit executable path
- [Adding Files](#adding-files) - Choose whether dropped folders include their subfolders
- [Batch Validation](#batch-validation) - Control validation strictness for your batches
- [User Interface](#user-interface) - Theme, display, and saved results
- [Logging](#logging) - Log viewer and verbosity settings
- [Support](#support) - Link to the project's sponsor page
- [About](#about) - Version, license, and attribution info

---

## Mkvpropedit

### Executable Selection

Choose between using the bundled `mkvpropedit` executable or specifying a custom path to your own installation.

| Option       | Description                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------- |
| **Included** | Uses the `mkvpropedit` executable that is bundled with the application release. This is the default and recommended option. |
| **Custom**   | Lets you specify the path to your own `mkvpropedit` executable.                                                             |

When **Custom** is selected, an additional section appears where you can see the currently configured path and use the **Browse...** button to locate the executable on your system.

:::note
On non-Windows platforms (experimental Skia target), custom path mode is always enabled since the bundled executable is Windows-only.
:::

---

## Adding Files

### Include subfolders

Choose whether dropping a folder on the **Input** page also adds files from its subfolders.

- **Enabled**: Adds the `.mkv` files in the dropped folder and all of its subfolders
- **Disabled** _(default)_: Adds only the `.mkv` files directly inside the dropped folder

Files you drop or select directly are always added. See [Dropping folders](/docs/user-guide#dropping-folders) for how folders are searched.

---

## Batch Validation

These settings control which differences between supported files block **Apply Changes**. Checks run automatically when files are added or removed and when validation settings change. Open the **Validation** tab to [compare scanned values and see filenames](/docs/user-guide#review).

### Strictness Mode

| Mode        | Behavior                                                                                                        |
| ----------- | --------------------------------------------------------------------------------------------------------------- |
| **Strict**  | Track count and language differences block edits. Default and forced flag differences are advisory. _(default)_ |
| **Lenient** | Track differences are advisory. They remain visible but do not block edits.                                     |
| **Custom**  | Configure the severity for each validation check independently.                                                 |

**Unsupported files always block edits**, even in Lenient mode or when track checks are off. They are not included in the track comparisons.

### Strict Mode Details

The Strict preset applies the following validation severity levels:

| Check                                         | Severity |
| --------------------------------------------- | -------- |
| Track count parity                            | Error    |
| Audio / Video / Subtitle language consistency | Error    |
| Audio default flag                            | Warning  |
| Audio forced flag                             | Warning  |
| Video default flag                            | Warning  |
| Subtitle forced flag                          | Warning  |

### Lenient Mode Details

The Lenient preset lowers all track consistency checks to informational level:

| Check                                         | Severity |
| --------------------------------------------- | -------- |
| Track count parity                            | Info     |
| Audio / Video / Subtitle language consistency | Info     |
| Audio / Video default flag                    | Info     |
| Audio / Subtitle forced flag                  | Info     |

### Custom Mode Details

In Custom mode, a validation grid appears where you can independently control the severity for each check, per track type.

#### Severity Levels

| Severity    | Description                                                        |
| ----------- | ------------------------------------------------------------------ |
| **Off**     | Validation check is disabled entirely                              |
| **Info**    | Listed under **Advisory** as information and does not block edits     |
| **Warning** | Listed under **Advisory** as a warning and does not block edits       |
| **Error**   | Listed under **Blocking** and blocks **Apply Changes** until resolved |

#### Track Count Parity

A global check that compares the number of audio, video, and subtitle tracks across supported files.

#### Per-Track-Type Checks

The following checks can be configured separately for audio, video, and subtitle tracks:

| Check                        | Audio | Video | Subtitle |
| ---------------------------- | ----- | ----- | -------- |
| **Language consistency**     | Yes   | Yes   | Yes      |
| **Default flag consistency** | Yes   | Yes   | —        |
| **Forced flag consistency**  | Yes   | —     | Yes      |

- **Language consistency** - Validates that language tags match across files for each track position
- **Default flag consistency** - Validates that the default track flag is consistent across files
- **Forced flag consistency** - Validates that the forced track flag is consistent across files

---

## User Interface

### Theme

Choose the application's visual appearance:

| Theme      | Description                                                             |
| ---------- | ----------------------------------------------------------------------- |
| **Light**  | Light background with dark text                                         |
| **Dark**   | Dark background with light text                                         |
| **System** | Automatically matches your operating system's theme setting _(default)_ |

### Track Availability Display

Show detailed file count (e.g., "X/Y files") together with colored indicators in track selection dropdowns. This helps you see at a glance how many files in the batch have a particular track property value.

- **Enabled** _(default)_: Colored dot indicators are shown together with "X/Y files" text
- **Disabled**: Only colored dot indicators are shown

### Saved results

Choose how many finished batches to keep on the **Results** page, from 1 to 100. The default is 20. When more runs are saved, the oldest results are removed first.

If lowering the limit would remove saved results, the app shows how many would be removed. Select **Remove results** to apply the new limit, or **Cancel** to keep both the previous limit and your saved results. This does not change your media files.

If the setting is read-only because history could not be read, [recover the history](/docs/faq#why-does-results-say-history-needs-recovery) before changing the limit.

---

## Logging

### Show Log Viewer

Display a log viewer tab in the navigation menu to monitor application logs in real-time.

- **Enabled**: A "Logs" tab appears in the navigation sidebar
- **Disabled** _(default)_: The log viewer tab is hidden

### Log Level

Controls the verbosity of the application's logging output:

| Level           | Description                                                            |
| --------------- | ---------------------------------------------------------------------- |
| **Verbose**     | Most detailed; logs everything including low-level internal operations |
| **Debug**       | Detailed diagnostic information useful for troubleshooting             |
| **Information** | Standard operational messages _(default)_                              |
| **Warning**     | Only potentially harmful situations and errors                         |
| **Error**       | Only error events                                                      |
| **Fatal**       | Only the most critical failures that cause the application to stop     |

:::tip
Set the log level to **Debug** or **Verbose** when troubleshooting an issue before reporting a bug. This provides the most useful diagnostic information.
:::

:::note
The log level can be overridden in the application's `appsettings.json` configuration file. When `LoggingOptions.MinimumLevel` is set there, the UI log level selector is disabled and the configured level is used instead.
:::

---

## Support

Select **Support the project** to open the [Sponsor](/sponsor) page in your browser. You can also get there from the heart icon next to Settings.

---

## About

The About section shows version information, licensing, third-party dependencies, and useful links related to the project.

### Check for critical advisories

By default, the app shows saved warnings at startup and checks this website in the background when due, at most once a day after a successful check. It matches warnings to your version and installation locally. For example, a warning about the installer will not appear in a standalone copy. No media files, filenames or batch settings are sent. Turning off this setting stops these checks and hides the warnings.

Select **Critical advisory** on the left of the bottom bar to review warnings, even when **Apply Changes** is unavailable. In a narrow window, look for the warning triangle.

The app shows each critical advisory once per session, at startup or when it first learns about the issue. If a new warning arrives during processing, the app shows it after the batch finishes. **Apply Changes** does not repeat the warning or wait for an online check. You can work offline, but the app cannot learn about new risks until a check succeeds.

- **Version details** always shows the advisory ID, your installed version, affected versions and whether a fix has been announced. It works offline, even if the website won't load.
- **View advisory** opens the full article online with guidance on how to check your files and what to do next. This option appears when the app has a current link to the article.
- **View update** only appears when a recommended release is available through your installation source. The first version to fix an issue may not be the recommended update. Store installations use the Microsoft Store, not GitHub downloads.
