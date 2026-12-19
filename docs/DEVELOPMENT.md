# Developing Promptly

[Back to the README](../README.md)

## Project layout

| Path | Responsibility |
| --- | --- |
| `web/main.js` | Library, editor, categories, settings and import validation |
| `web/quick.js` | Keyboard navigation and clipboard requests |
| `web/shared.js` | Starter prompts, keyword ranking and shared UI helpers |
| `src-tauri/src/main.rs` | Tauri commands, shortcuts, menu bar, backup dialogs and SQLite |
| `src-tauri/src/platform.rs` | Platform-specific clipboard and focus handling |
| `src-tauri/src/clipboard.m` | AppKit integration for macOS |
| `tests/ui.cjs` | Browser tests with an isolated, simulated Tauri bridge |

## macOS

Run `./build-mac.sh` from the repository root. Set `OUTPUT_DIR` to change the destination directory. The script uses Cargo's locked dependency versions and verifies the local signature.

For a native smoke test, open a blank TextEdit document and press Command + Shift + Space. Search for `review`, press Enter and then paste manually. Check that the selected prompt appears exactly once. Repeat with Escape and verify that the clipboard stays unchanged.

## Windows

The Windows implementation uses Win32 for window focus and arboard for clipboard access. It still needs native validation. Install Rust with the MSVC toolchain, Visual Studio Build Tools with Desktop development with C++, the Windows SDK and WebView2. From the repository root, run the following in PowerShell.

```powershell
cargo build --manifest-path src-tauri/Cargo.toml --release --locked
.\src-tauri\target\release\promptly.exe
```

The default shortcut is Ctrl + Shift + Space. Check registration, tray behavior and clipboard handling on a real Windows desktop before distributing a build.

## UI tests

Use Node.js, npm and an installed Chromium-based browser. On macOS with Google Chrome, run these commands from the repository root.

```sh
npm install --no-save --package-lock=false playwright-core@1.52.0
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tests/ui.cjs
```

Set `PREVIEW="$PWD/docs/"` alongside `CHROME` to regenerate the README screenshots. The test uses an isolated browser context with sample data. It covers duplicate keywords, persistence across reloads, search ranking, category removal, favorites, list view, settings and copying with Enter. It does not exercise OS shortcuts or write to the real clipboard.

## Storage

The library is a single versioned JSON document inside SQLite. The size limit is 32 MB of compact JSON. The Mac app deliberately keeps its original storage folder across bundle ID changes. Test destructive import scenarios on a disposable library. Keep database files and personal exports out of commits.
