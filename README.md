<div align="center">
  <img src="src-tauri/icons/icon.png" width="92" alt="">
  <h1>Promptly</h1>
  <p><strong>A keyboard shortcut for your prompt library.</strong></p>
  <p>Save a prompt once. Find it by keyword from any app. Paste it when you're ready.</p>
  <p>
    <a href="https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.1/Promptly-1.2.1-macOS-arm64.zip"><strong>↓ Download for Mac</strong></a> &nbsp; · &nbsp;
    <a href="https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0-windows/Promptly-Windows-x64-Setup.exe"><strong>↓ Download for Windows</strong></a><br>
    <sub>Mac 1.2.1 · Apple Silicon &nbsp; / &nbsp; Windows 1.2.0 · x64</sub>
  </p>
  <p>
    <a href="#install-on-macos">Mac setup</a> ·
    <a href="#install-on-windows">Windows setup</a> ·
    <a href="#quick-copy">Quick Copy</a> ·
    <a href="#build-on-macos">Build on macOS</a> ·
    <a href="#your-data">Your data</a> ·
    <a href="docs/DEVELOPMENT.md">Development</a>
  </p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/dark.png">
    <img src="docs/light.png" alt="Promptly showing nine starter prompts, with favorites, color-coded categories and tags in the sidebar" width="100%">
  </picture>
  <p><sub>macOS · Windows · Tauri 2 · Rust · SQLite &nbsp; / &nbsp; <a href="docs/light.png">Light</a> · <a href="docs/dark.png">Dark</a></sub></p>
</div>

## Install on macOS

1. [Download the Mac app](https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.1/Promptly-1.2.1-macOS-arm64.zip) and unzip it.
2. Quit any running copy of Promptly, then drag **Promptly.app** into **Applications**.
3. Open Promptly and try [Quick Copy](#quick-copy).

This download is for **Apple Silicon** Macs only. The app is locally signed and has not been notarized by Apple, so macOS may block the first launch. You can also [build it from source](#build-on-macos).

[Release notes](https://github.com/francescopiocirillo/Promptly/releases/tag/v1.2.1) · [SHA-256 checksum](https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.1/SHA256SUMS.txt)

## Install on Windows

1. [Download the x64 installer](https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0-windows/Promptly-Windows-x64-Setup.exe) for 64-bit Windows 10 or 11.
2. Run **Promptly-Windows-x64-Setup.exe**. Setup installs for your account and can download Microsoft Edge WebView2 if it is missing.
3. Launch Promptly and press **Ctrl + Shift + Space** to open Quick Copy. Type `review`, press **Enter**, then paste with **Ctrl + V**.

Prefer to skip installation? [Download the standalone executable](https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0-windows/Promptly-Windows-x64.exe). It uses the same local library and requires the [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). If you use launch at login, move the executable to its permanent folder first.

Both files are unsigned. Windows may show an unknown publisher warning. [Check the SHA-256 hashes](https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0-windows/SHA256SUMS-Windows.txt) against the file you downloaded. See the [Windows release notes](https://github.com/francescopiocirillo/Promptly/releases/tag/v1.2.0-windows) for details.

## Quick Copy

Imagine you're reviewing a pull request and want to reuse your code review prompt. Open Quick Copy and type `review`. Press <kbd>Enter</kbd> to copy the prompt and close the picker. Paste it wherever you want the text.

<p align="center">
  <img src="docs/quick.png" width="620" alt="Typing re in Quick Copy brings up Rewrite for clarity, Code review and Short video ideas">
</p>

Exact keywords rank first. If you forget a keyword, search for a word in the title, prompt, category or tags. The leading slash is optional.

| Action | macOS | Windows |
| --- | --- | --- |
| Open Quick Copy from any app | ⌘ Shift Space | Ctrl + Shift + Space |
| Move through results | ↑ or ↓ | ↑ or ↓ |
| Copy and close | Enter or ⌘ C | Enter or Ctrl + C |
| Paste in the destination app | ⌘ V | Ctrl + V |
| Close without copying | Esc | Esc |
| Search the library | ⌘ K | Ctrl + K |
| Create a prompt | ⌘ N | Ctrl + N |

If another app uses the shortcut, choose a different one in **Settings → Global shortcut**.

## Keep Quick Copy running in the background

Close the library with the red close button on macOS or **X** on Windows. The window disappears from the Dock or taskbar and your Quick Copy shortcut stays active. Minimizing the window keeps it on the Dock or taskbar.

- **Open the library again** from the Promptly icon in the Mac menu bar or Windows system tray. Choose **Open Promptly**.
- **Start in the background** by enabling **Settings → Launch in the background at login**.
- **Stop Promptly** with **Quit Promptly**. This also releases the global shortcut.

## Make the library yours

- **Start with nine examples.** Edit a card or duplicate it to make your own version. Each prompt gets a unique keyword, such as `/rewrite` or `/notes`.
- **Organize by project or task.** Give each prompt a category and as many tags as you need. Deleting a category keeps its prompts.
- **Find what you use most.** Star favorites, browse recent copies or sort by usage. Switch between cards and a compact list.

## Build on macOS

The Mac build has been tested on Apple Silicon. You need Xcode Command Line Tools and a [stable Rust toolchain](https://rustup.rs/). The frontend ships with the source, so building the app requires no Node.js setup.

```sh
git clone https://github.com/francescopiocirillo/Promptly.git
cd Promptly
./build-mac.sh
open dist/Promptly.app
```

The script builds a release binary and signs the app locally. The bundle is **ad hoc signed and not notarized by Apple**. Quit any running copy before switching builds. If you move the app to Applications, enable launch at login after the move.

For Windows builds, see the [development guide](docs/DEVELOPMENT.md#windows) and [Windows CI results](https://github.com/francescopiocirillo/Promptly/actions/workflows/windows.yml).

## Your data

Promptly works offline. It has no account, cloud sync, telemetry or AI API calls. Copying replaces your system clipboard. You decide when to paste, and the app needs no macOS Accessibility permission.

| Platform | Local library |
| --- | --- |
| macOS | `~/Library/Application Support/it.promptly.desktop/prompts.sqlite` |
| Windows | `%APPDATA%\it.promptly.windows\prompts.sqlite` |

Updates preserve existing prompts, keywords, categories and tags, including their original language.

Use **Settings → Export** to save a JSON backup. **Import replaces the current library** after confirmation. Export first if you want to keep both versions. The database and exports are unencrypted, so keep secrets out of your prompts.

## Credits

Built with [Tauri](https://tauri.app/) and [SQLite](https://sqlite.org/). The interface uses [Inter](web/Inter-LICENSE.txt) and [Lucide](web/Lucide-LICENSE.txt), both bundled locally.
