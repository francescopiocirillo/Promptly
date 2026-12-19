<div align="center">
  <img src="src-tauri/icons/icon.png" width="92" alt="">
  <h1>Promptly</h1>
  <p><strong>A keyboard shortcut for your prompt library.</strong></p>
  <p>Save a prompt once. Find it by keyword from any app. Paste it when you're ready.</p>
  <p>
    <a href="https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0/Promptly-1.2.0-macOS-arm64.zip"><strong>↓ Download Promptly for Mac</strong></a><br>
    <sub>Apple Silicon · macOS 12 or later · v1.2.0 · 4.9 MB ZIP</sub>
  </p>
  <p>
    <a href="#install-on-macos">Install</a> ·
    <a href="#quick-copy">Quick Copy</a> ·
    <a href="#build-on-macos">Build on macOS</a> ·
    <a href="#your-data">Your data</a> ·
    <a href="docs/DEVELOPMENT.md">Development</a>
  </p>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/dark.png">
    <img src="docs/light.png" alt="Promptly showing nine starter prompts, with favorites, color-coded categories and tags in the sidebar" width="100%">
  </picture>
  <p><sub>macOS · Tauri 2 · Rust · SQLite &nbsp; / &nbsp; <a href="docs/light.png">Light</a> · <a href="docs/dark.png">Dark</a></sub></p>
</div>

## Install on macOS

1. [Download the Mac app](https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0/Promptly-1.2.0-macOS-arm64.zip) and unzip it.
2. Quit any running copy of Promptly, then drag **Promptly.app** into **Applications**.
3. Open Promptly and try [Quick Copy](#quick-copy).

This download is for **Apple Silicon** Macs only. The app is locally signed and has not been notarized by Apple, so macOS may block the first launch. You can also [build it from source](#build-on-macos).

[Release notes](https://github.com/francescopiocirillo/Promptly/releases/tag/v1.2.0) · [SHA-256 checksum](https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0/SHA256SUMS.txt)

## Quick Copy

Imagine you're reviewing a pull request and want to reuse your code review prompt. With Promptly running, press <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>Space</kbd> and type `review`. Press <kbd>Enter</kbd> to copy the prompt and close the picker. Use <kbd>⌘</kbd> <kbd>V</kbd> wherever you want the text.

<p align="center">
  <img src="docs/quick.png" width="620" alt="Typing re in Quick Copy brings up Rewrite for clarity, Code review and Short video ideas">
</p>

Exact keywords rank first. If you forget a keyword, search for a word in the title, prompt, category or tags. The leading slash is optional.

| Action | macOS |
| --- | --- |
| Open Quick Copy from any app | <kbd>⌘</kbd> <kbd>⇧</kbd> <kbd>Space</kbd> |
| Move through results | <kbd>↑</kbd> or <kbd>↓</kbd> |
| Copy and close | <kbd>Enter</kbd> or <kbd>⌘</kbd> <kbd>C</kbd> |
| Close without copying | <kbd>Esc</kbd> |
| Search the library | <kbd>⌘</kbd> <kbd>K</kbd> |
| Create a prompt | <kbd>⌘</kbd> <kbd>N</kbd> |

If another app uses the shortcut, choose a different one in **Settings → Global shortcut**. Closing the library keeps Promptly in the menu bar. Launch at login is optional.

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

Windows support is experimental. The Windows code has not been built or tested for this version. See the [development guide](docs/DEVELOPMENT.md#windows) for prerequisites.

## Your data

Promptly works offline. It has no account, cloud sync, telemetry or AI API calls. Copying replaces your system clipboard. You decide when to paste, and the app needs no macOS Accessibility permission.

The Mac library lives in `~/Library/Application Support/it.promptly.desktop/prompts.sqlite`. Updates preserve existing prompts, keywords, categories and tags, including their original language.

Use **Settings → Export** to save a JSON backup. **Import replaces the current library** after confirmation. Export first if you want to keep both versions. The database and exports are unencrypted, so keep secrets out of your prompts.

## Credits

Built with [Tauri](https://tauri.app/) and [SQLite](https://sqlite.org/). The interface uses [Inter](web/Inter-LICENSE.txt) and [Lucide](web/Lucide-LICENSE.txt), both bundled locally.
