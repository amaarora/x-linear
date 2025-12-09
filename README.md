# Tweet to Linear

Save tweets to Linear with one click. Full tweet content extracted automatically.

> **Note:** 100% vibe coded with AI assistance.

## Screenshots

<div align="center">
  <img src="public/extension.png" alt="Extension popup" width="400">
  <br><br>
  <img src="public/linear-board.png" alt="Saved tweets in Linear" width="800">
</div>

## Quick Start

1. **Get Linear API Key**: [linear.app/settings/api](https://linear.app/settings/api)
2. **Install Extension**: Load unpacked from `chrome://extensions/` (enable Developer mode)
3. **Configure**: Click extension icon → Settings → paste API Key and Team ID (e.g., "ENG")
4. **Use**: On any tweet on x.com, click extension icon → Save to Linear

## Features

- Full tweet content extraction
- Source URL linked at top
- Clean UI with Linear branding
- Works on x.com
- Supports team keys or UUIDs

## Distribution

### Option 1: Share via GitHub (Easiest)

Users can install directly from your GitHub repo:
```bash
git clone https://github.com/yourusername/twitter-to-linear-extension
# Then load unpacked in chrome://extensions/
```

### Option 2: Chrome Web Store (Official)

For one-click installation:

1. **Register**: [$5 fee at Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)
2. **Package**: `zip -r extension.zip . -x "*.git*" "*.DS_Store"`
3. **Upload**: Add description, screenshots, and submit for review (~2-3 days)
4. **Done**: Users can install with one click from the store

Update `manifest.json` version number for each release.

## Contributing

Found a bug? [Open an issue](../../issues)

## License

MIT
