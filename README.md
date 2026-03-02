# vsix-download

A Chrome extension that adds a **Download** button to VS Code Marketplace extension pages, allowing you to download `.vsix` files directly.

## Features

- Adds a "Download" button right next to the "Install" button on any VS Code Marketplace extension page
- One-click download of the current version `.vsix` file
- Button style matches the original Install button (color, size, font)
- Supports SPA navigation — button auto-updates when switching between extensions

## How It Works

### Download URL

VS Code Marketplace provides an undocumented API to download `.vsix` packages:

```
https://marketplace.visualstudio.com/_apis/public/gallery/publishers/{publisher}/vsextensions/{extension}/{version}/vspackage
```

For example, given the page `https://marketplace.visualstudio.com/items?itemName=zxh404.vscode-proto3`:

| Field | Value | Source |
|-------|-------|--------|
| publisher | `zxh404` | URL parameter `itemName`, before the dot |
| extension | `vscode-proto3` | URL parameter `itemName`, after the dot |
| version | `0.5.5` | Extracted from page DOM |

Final URL: `https://marketplace.visualstudio.com/_apis/public/gallery/publishers/zxh404/vsextensions/vscode-proto3/0.5.5/vspackage`

### Implementation Logic

1. **Parse URL** — Extract `publisher` and `extension` from the `itemName` query parameter
2. **Extract version** — Read the version number from the page DOM (with multiple fallback strategies for different page structures)
3. **Build download URL** — Fill the template with the extracted values
4. **Inject button** — Clone the Install button to inherit its exact style, replace text with "Download", set `href` to the download URL, and insert it next to the Install button
5. **Handle SPA navigation** — Use `MutationObserver` to detect URL changes and re-inject the button when the user navigates to a different extension page
6. **Auto-recovery** — Continuously monitor the DOM; if the button is removed by the page framework re-rendering, automatically re-inject it (debounced at 300ms to avoid excessive triggers)

## Project Structure

```
├── manifest.json   # Chrome Extension manifest (V3)
├── content.js      # Core logic: parse, extract, build URL, inject button
├── content.css     # Supplementary styles
└── icons/          # Extension icons (16/48/128px)
```

## Installation

1. Open Chrome and navigate to `chrome://extensions/`
2. Enable **Developer mode** (top right toggle)
3. Click **Load unpacked** and select this project folder
4. Visit any VS Code Marketplace extension page — the Download button will appear next to Install

## License

MIT
