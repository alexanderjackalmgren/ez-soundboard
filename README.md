# EZ Soundboard

Theme-agnostic desktop soundboard for tabletop / party sessions. Boot from an executable, load local or web audio clips, set volume per pad, and fire them with the mouse or numpad.

## Stack

| Layer | Choice |
|---|---|
| Desktop shell | Electron |
| UI | React 19 + TypeScript |
| Bundler | Vite |
| Packaging | electron-builder (Windows NSIS + portable `.exe`) |
| Audio | Web Audio / HTMLAudioElement (per-clip + master volume) |

Why this stack: ships a double-clickable Windows app, uses the browser audio APIs for reliable clip playback and volume, and stays visually neutral so any campaign theme can sit on top later.

## Features (v0.2.0)

- Starts as **3×3**; **+** on the right adds a column, **+** under adds a row (up to 8×8)
- **Edit (✎)** mode: click a pad to assign audio; **⌨** binds any key (Esc cancels)
- Per-pad volume slider under assigned pads
- Master volume + green / orange / red clip-level meter
- **Options**: language (English / Svenska)
- Board persists between launches
- Theme-agnostic UI

## Develop

```bash
npm install
npm run dev:electron
```

Renderer-only (no file/URL IPC):

```bash
npm run dev
```

## Build executable

```bash
npm run build:app
```

Artifacts land in `release/` (installer + portable exe).

## Versioning

See [VERSIONING.md](./VERSIONING.md) and [CHANGELOG.md](./CHANGELOG.md).

- `0.0.x` — minor changes  
- `0.x.0` — medium changes → push  
- `x.0.0` — major changes → push  

```bash
npm run version:patch
npm run version:minor
npm run version:major
npm run changelog:add -- "Describe change"
npm run release:check
```
