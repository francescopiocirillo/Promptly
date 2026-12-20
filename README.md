<div align="center">
  <img src="src-tauri/icons/icon.png" width="92" alt="">
  <h1>Promptly</h1>
  <p><strong>A keyboard shortcut for your prompt library.</strong></p>
  <p>Save a prompt once. Find it by keyword from any app. Paste it when you're ready.</p>
  <p>
    <a href="https://francescopiocirillo.github.io/Promptly/"><strong>Open Promptly Web ↗</strong></a> &nbsp; · &nbsp;
    <a href="https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.1/Promptly-1.2.1-macOS-arm64.zip"><strong>↓ Download for Mac</strong></a> &nbsp; · &nbsp;
    <a href="https://github.com/francescopiocirillo/Promptly/releases/download/v1.2.0-windows/Promptly-Windows-x64-Setup.exe"><strong>↓ Download for Windows</strong></a><br>
    <sub>Mac 1.2.1 · Apple Silicon &nbsp; / &nbsp; Windows 1.2.0 · x64</sub>
  </p>
  <p>
    <a href="#web-and-mobile">Web &amp; mobile</a> ·
    <a href="#browser-extension">Extension</a> ·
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
  <p><sub>Web · iOS · Android · macOS · Windows &nbsp; / &nbsp; <a href="docs/light.png">Light</a> · <a href="docs/dark.png">Dark</a></sub></p>
</div>

## Web and mobile

<img align="right" width="190" src="docs/mobile.png" alt="The Promptly library on a phone, with search, tags and copy buttons">

[Open Promptly Web](https://francescopiocirillo.github.io/Promptly/) in your browser. You can use it without installing anything. Search, edit, organize and copy prompts from your phone or computer. Open **Settings** and check for **Ready offline** before disconnecting.

- **Chrome or Edge** · Choose **Settings → Install app** in Promptly or use the browser’s install menu.
- **iPhone or iPad** · Open the link in Safari, use **Share → Add to Home Screen** and open the new icon.
- **Mac with Safari** · Use **File → Add to Dock** where available.

**Bringing your library from desktop?** Export a JSON file in the desktop app. In the web app, choose **Settings → Import**. **Merge** adds new keywords and keeps existing prompts with the same keyword. **Replace** overwrites the web library after confirmation. Use Replace if you want your desktop prompts to replace the nine examples. Install first and import in the browser or installed app you plan to use.

Your web library stays in the current browser profile. It does not automatically sync with the desktop app or other devices. Clearing site data can erase it. Export regular backups and keep them private.

<br clear="right">

## Browser extension

[Download Quick Copy for Chrome and Edge](https://francescopiocirillo.github.io/Promptly/Promptly-Quick-Copy.zip) to bring up the web picker while another app is active. The extension is optional. The desktop app already includes its own global shortcut.

1. Unzip the file into a permanent folder. This is an unpacked extension, not a store listing.
2. In the **same desktop browser profile** as Promptly Web, open `chrome://extensions` or `edge://extensions`. Enable **Developer mode**, choose **Load unpacked** and select the folder containing `manifest.json`.
3. Open **Keyboard shortcuts** on the extensions page. Confirm that **Open Quick Copy** has a shortcut and select **Global** if available. The suggested keys are **⌘ Shift 9** on Mac and **Ctrl + Shift + 9** on Windows. Change them if another app uses them.
4. Keep the browser running. Press the shortcut or click the extension icon, enter a keyword and press **Enter**. Paste manually where you need the text.

The launcher opens [Quick Copy](https://francescopiocirillo.github.io/Promptly/quick.html) on the same origin as the PWA. It requests no host permissions and injects no scripts into other sites. Your first visit needs an internet connection. If you have both apps, their default shortcuts are different so you can keep both running.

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
| Open desktop Quick Copy from any app | ⌘ Shift Space | Ctrl + Shift + Space |
| Move through results | ↑ or ↓ | ↑ or ↓ |
| Copy and close | Enter or ⌘ C | Enter or Ctrl + C |
| Paste in the destination app | ⌘ V | Ctrl + V |
| Close without copying | Esc | Esc |
| Search the library | ⌘ K | Ctrl + K |
| Create a prompt | ⌘ N | Ctrl + N |

If another app uses the shortcut, choose a different one in **Settings → Global shortcut**.

## Keep the desktop app running in the background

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
| Web | IndexedDB in the active browser profile |
| macOS | `~/Library/Application Support/it.promptly.desktop/prompts.sqlite` |
| Windows | `%APPDATA%\it.promptly.windows\prompts.sqlite` |

Updates preserve existing prompts, keywords, categories and tags, including their original language.

Use **Settings → Export** to save a JSON backup. **Desktop import replaces the current library** after confirmation. Web import also offers a merge option. Export first if you want to keep both versions. The database and exports are unencrypted, so keep secrets out of your prompts.

## Credits

Built with [Tauri](https://tauri.app/) and [SQLite](https://sqlite.org/). The interface uses [Inter](web/Inter-LICENSE.txt) and [Lucide](web/Lucide-LICENSE.txt), both bundled locally.
