# EZ Soundboard

Desktop soundboard for tabletop / party sessions. Boot from an executable, load local or web audio clips, set volume per pad, and fire them with the mouse or hotkeys.

## Stack

| Layer | Choice |
|---|---|
| Desktop shell | Electron |
| UI | React 19 + TypeScript |
| Bundler | Vite |
| Packaging | electron-builder (Windows NSIS + portable `.exe`) |
| Audio | Web Audio / HTMLAudioElement (per-clip + master volume) |

Why this stack: ships a double-clickable Windows app and uses the browser audio APIs for reliable clip playback and volume.

## Features (v0.3.0)

- **Scenes** with tabs — each scene has its own pads/hotkeys (same keys, different clips)
- Bind a **key combo** per scene to switch instantly
- Optional **always-on-top scene indicator** widget (Options toggle)
- **Ambience** section for long looping atmosphere beds
- Starts as **3×3**; **+** adds rows/columns (up to 8×8)
- **Edit (✎)** mode: assign audio; **⌨** binds pad keys
- Per-pad volume + master SFX meter (green / orange / red)
- **Options**: language (English / Svenska)
- Board persists between launches
- Standard dark UI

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
