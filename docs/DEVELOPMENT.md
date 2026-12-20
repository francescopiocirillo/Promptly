# Developing Promptly

[Back to the README](../README.md)

## Project layout

Promptly has one interface and two runtimes. Both desktop targets load `web/` directly through Tauri. The PWA build copies that interface and loads `pwa/browser.js` before `web/shared.js`. Shared scripts use the same `invoke` and `listen` API in both runtimes. When adding a shared command, implement it in both adapters and test both paths.

| Target | Entry point | Output | Verification |
| --- | --- | --- | --- |
| [macOS](#macos) | [build-mac.sh](../build-mac.sh) | `dist/Promptly.app` | Local signature and TextEdit smoke test |
| [Windows](#windows) | [Windows workflow](../.github/workflows/windows.yml) | Standalone EXE and NSIS installer | Install, launch, clipboard and Quick Copy tests |
| [Web](#promptly-web) | [pwa/build.py](../pwa/build.py) | `dist/site/` on GitHub Pages | [pwa/test.cjs](../pwa/test.cjs) |
| Optional web launcher | [extension/launcher.js](../extension/launcher.js) | `dist/site/Promptly-Quick-Copy.zip` | Load unpacked in a disposable browser profile |

The launcher opens the deployed web picker in the current browser profile. It has no storage adapter of its own.

### Source files

| Path | Responsibility |
| --- | --- |
| `web/main.js` | Library, editor, categories, settings and import validation |
| `web/quick.js` | Keyboard navigation and clipboard requests |
| `web/shared.js` | Starter prompts, keyword ranking and shared UI helpers |
| `src-tauri/src/main.rs` | Tauri commands, shortcuts, menu bar, backup dialogs and SQLite |
| `src-tauri/src/platform.rs` | Platform-specific clipboard and focus handling |
| `src-tauri/src/clipboard.m` | AppKit integration for macOS |
| `pwa/browser.js` | Web commands, IndexedDB, install controls and backup handling |
| `pwa/sw.js` | Offline caching and updates |
| `pwa/mobile.css` | Responsive web layouts |
| `extension/manifest.json` | Launcher version and suggested global shortcuts |
| `tests/ui.cjs` | Browser tests with an isolated, simulated Tauri bridge |

## macOS

Run `./build-mac.sh` from the repository root. Set `OUTPUT_DIR` to change the destination directory. The script uses Cargo's locked dependency versions and verifies the local signature.

For a native smoke test, open a blank TextEdit document and press Command + Shift + Space. Search for `review`, press Enter and then paste manually. Check that the selected prompt appears exactly once. Repeat with Escape and verify that the clipboard stays unchanged.

## Windows

Install Rust with the x64 MSVC toolchain, Visual Studio Build Tools with Desktop development with C++, the Windows SDK and Microsoft Edge WebView2. Building the installer also requires Node.js and npm for the Tauri CLI.

From the repository root in PowerShell, build and run the standalone app with these commands.

```powershell
cargo build --manifest-path src-tauri/Cargo.toml --release --locked
.\src-tauri\target\release\promptly.exe
```

Quit Promptly from the tray before packaging or switching builds. The following command generates a per-user installer in `src-tauri/target/release/bundle/nsis/`.

```powershell
npx --yes @tauri-apps/cli@2 build --bundles nsis --ci -- --locked
```

The [Windows workflow](../.github/workflows/windows.yml) runs the UI suite in Chrome, checks Unicode clipboard round trips, installs the resulting package on an isolated runner, launches the app, verifies that WebView2 initializes SQLite and checks single-instance behavior. The native clipboard test is opt-in because it replaces clipboard contents.

The [Quick Copy workflow](../.github/workflows/quick-copy.yml) tests the published standalone executable against a separate Windows Forms window. Update the release URL and pinned SHA-256 digest together when publishing a new version.

For an interactive check, open Notepad and press Ctrl + Shift + Space. Type `review`, press Enter and then Ctrl + V. Confirm that the prompt appears exactly once. Close the library window and repeat with the app in the system tray. Try an alternate shortcut in Settings if the default is already assigned.

## UI tests

Use Node.js, npm and an installed Chromium-based browser. On macOS with Google Chrome, run these commands from the repository root.

```sh
npm install --no-save --package-lock=false playwright-core@1.52.0
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node tests/ui.cjs
```

Set `PREVIEW="$PWD/docs/"` alongside `CHROME` to regenerate the README screenshots. The test uses an isolated browser context with sample data. It covers duplicate keywords, persistence across reloads, search ranking, category removal, favorites, list view, settings and copying with Enter. It does not exercise OS shortcuts or write to the real clipboard.

## Desktop storage

The library is a single versioned JSON document inside SQLite. The size limit is 32 MB of compact JSON. The Mac app deliberately keeps its original storage folder across bundle ID changes. Test destructive import scenarios on a disposable library. Keep database files and personal exports out of commits.

## Promptly Web

The PWA and Tauri share the library UI in `web/`. The web build adds a browser adapter, responsive styles, a manifest and a service worker. It exclusively copies allowlisted public assets into `dist/site`. The desktop build does not depend on the web deployment.

```sh
python3 pwa/build.py
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist/site
```

Open [localhost](http://127.0.0.1:8080/) and check **Settings → Ready offline**. Close all Promptly tabs to let a newer service worker activate. The cache name is based on the content of all shipped files. Library records live in IndexedDB and are independent of this cache.

Run the test below after installing playwright-core as described above. It uses a temporary HTTP server and a disposable browser context. Clipboard calls are intercepted for this suite. To check a deployed build, set `PWA_URL` to its HTTPS URL including the trailing slash.

```sh
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" node pwa/test.cjs
```

### Publishing

The [Pages workflow](../.github/workflows/pages.yml) builds, tests and deploys the site on changes to the PWA, shared frontend or extension on main. The deployment includes `Promptly-Quick-Copy.zip`. Unzip that archive to test the complete extension, including the icons added by the build. The launcher points to the production Pages URL. For a fork, change the picker URL in `extension/launcher.js` before building.

The web library uses a single versioned record and atomic read/write transactions. A BroadcastChannel refreshes other open windows in the same profile. Origin storage is shared with other pages served from the same GitHub Pages host. No private prompts or JSON exports belong in the repository.

## Release checklist

- **Desktop** · Check the built version and architecture. Publish the tested binary and checksums under the platform tag. Keep older download URLs intact. Update the matching row and setup links in the [README](../README.md#choose-your-version). Link back to that table in every release so users can always find the other targets.
- **Web** · Check the Pages workflow, then test the live URL online and offline. The service worker revision identifies the deployed assets. Web deployments do not require a desktop version bump.
- **Extension** · Bump the manifest version when changing the launcher, update the README and test the ZIP from Pages. Check that the popup finds a sample keyword in the same profile and closes on copy.
