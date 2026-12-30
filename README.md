# Full Page Screenshot

Chrome extension that captures a full webpage or the visible viewport as a PNG, then opens a viewer to preview, copy, or download the image.

![Viewer showing a captured page with copy, download, and open-original actions](docs/viewer.png)

<p>
  <img src="docs/popup.png" alt="Extension popup with full-page and visible-area capture buttons" width="300" />
</p>

## Features

- Capture the full page by scrolling the document and stitching each viewport into one PNG
- Capture the visible area in a single step
- Preview the result in a built-in viewer that shows the image dimensions
- Copy the PNG to the clipboard, download it, or open the original image in a new tab
- Click the preview to switch between fit-to-width and actual size
- Keyboard shortcuts: <kbd>Ctrl+Shift+S</kbd> for a full page and <kbd>Ctrl+Shift+L</kbd> for the visible area
- Progress pill on the page while a full-page capture runs
- Last 5 captures kept in local extension storage

## Tech stack

- JavaScript, HTML, and CSS
- Chrome Extensions Manifest V3 (Chrome 102+)
- `chrome.tabs.captureVisibleTab` for viewport capture
- `OffscreenCanvas` for stitching full-page slices
- `chrome.storage.local` for recent captures

## Setup

1. Clone this repository
2. Open `chrome://extensions`
3. Enable **Developer mode**
4. Click **Load unpacked** and select the repository folder
5. Pin **Full Page Screenshot** from the extensions menu

The extension runs in the browser. It has no API keys, environment variables, or server to configure. Captures stay in local extension storage.

If you move the folder later, remove the extension and load it again from the new path.

## Usage

| Action | How |
| --- | --- |
| Full page screenshot | Popup → **Capture full page**, or <kbd>Ctrl+Shift+S</kbd> |
| Visible area screenshot | Popup → **Capture visible area**, or <kbd>Ctrl+Shift+L</kbd> |
| Copy result | Viewer → **Copy image** |
| Save result | Viewer → **Download PNG** |
| Open raw PNG | Viewer → **Open original** |
| Zoom | Click the image |

Shortcuts can be remapped at `chrome://extensions/shortcuts`.

## Permissions

- `activeTab`, `scripting`, `storage`, `unlimitedStorage`, `clipboardWrite`
- Host access to `<all_urls>` so the content script can scroll and measure the current page

## Limitations

- Chrome blocks captures of internal pages such as `chrome://`, the Chrome Web Store, and other extensions
- Fixed or sticky elements, including the capture progress pill, can repeat in full-page captures
- Pages that scroll inside an inner container may not capture fully

## Project layout

```
├── manifest.json    Extension config (Manifest V3)
├── background.js    Service worker: capture loop, stitching, storage
├── content.js       Page scrolling and progress overlay
├── popup.html/js    Toolbar popup
├── viewer.html/js   Preview, copy, and download
└── docs/            README screenshots
```
