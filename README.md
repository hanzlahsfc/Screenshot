# Full Page Screenshot (Chrome Extension)

Capture the **entire webpage** or just the **visible area** as a PNG — preview it, copy it straight to your clipboard, or download it.

Built with Chrome Manifest V3. No external permissions beyond what's needed, no data leaves your browser.

## Features

- **Full page capture** — automatically scrolls the page and stitches every viewport into one tall PNG
- **Visible area capture** — instant screenshot of what's currently on screen
- **HiDPI / Retina support** — respects `devicePixelRatio`, so shots are crisp on scaled displays
- **Viewer page** — every capture opens in a built-in viewer with:
  - **Copy image** — puts the PNG directly on the clipboard (paste into Slack, Word, Paint…)
  - **Download PNG**
  - **Open original** — raw image in its own tab
  - Click the image to toggle *fit-width* ↔ *actual size*
  - Keeps your last 5 screenshots
- **Keyboard shortcuts** for hands-free capturing
- **Progress pill** shown on the page while a full-page capture runs

## Installation

1. Download or clone this repo
2. Open `chrome://extensions` in Chrome (or Edge/Brave)
3. Enable **Developer mode** (top-right)
4. Click **Load unpacked** and select the project folder
5. Pin the extension from the puzzle-piece menu

> If you move the folder later, remove the extension and load it again from the new path.

## Usage

| Action | How |
|---|---|
| Full page screenshot | Popup → **Capture full page**, or press <kbd>Ctrl+Shift+S</kbd> |
| Visible area screenshot | Popup → **Capture visible area**, or press <kbd>Ctrl+Shift+L</kbd> |
| Copy result | Viewer page → **Copy image** |
| Save result | Viewer page → **Download PNG** |
| Zoom | Click the image |

Shortcuts can be remapped at `chrome://extensions/shortcuts`.

## How full-page capture works

1. A content script scrolls to the top, forces lazy images to load, and reports page geometry (scroll height, viewport size, device pixel ratio)
2. The background service worker steps down the page, calling `captureVisibleTab` at each position (rate-limited to stay under Chrome's 2 calls/second quota, with automatic retry)
3. All slices are composited onto one `OffscreenCanvas`, aligned so the bottom edge matches exactly
4. The final PNG is stored locally and opened in the viewer

## Limitations

- Chrome blocks captures of internal pages (`chrome://`, Chrome Web Store, other extensions)
- Elements with `position: fixed` / `position: sticky` (e.g. sticky headers) repeat in each slice of full-page captures — inherent to scroll-and-stitch techniques
- Pages that scroll inside inner containers (not the document) won't capture fully

## Files

```
├── manifest.json    Extension config (MV3)
├── background.js    Service worker: capture loop, stitching, storage
├── content.js       Page-side scrolling + progress overlay
├── popup.html/js    Toolbar popup UI
├── viewer.html/js   Screenshot preview, copy & download
```

## License

MIT
