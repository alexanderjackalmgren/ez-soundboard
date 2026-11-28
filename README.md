# EZ Soundboard

Desktop soundboard for tabletop and party sessions. Load local or web audio, set volumes, and fire clips with the mouse or hotkeys.

**Latest release:** [v1.0.2](https://github.com/alexanderjackalmgren/ez-soundboard/releases/tag/v1.0.2)

| Download | File |
|---|---|
| Portable (no install) | [`EZ Soundboard-1.0.2-portable-win-x64.exe`](https://github.com/alexanderjackalmgren/ez-soundboard/releases/download/v1.0.2/EZ.Soundboard-1.0.2-portable-win-x64.exe) |
| Installer | [`EZ Soundboard-Setup-1.0.2-win-x64.exe`](https://github.com/alexanderjackalmgren/ez-soundboard/releases/download/v1.0.2/EZ.Soundboard-Setup-1.0.2-win-x64.exe) |

Windows may show SmartScreen on first run (unsigned build) → **More info** → **Run anyway**.

The portable build keeps its `media/` folder (and a `data/` folder for settings) next to the `.exe`.

## Screenshots

### Main board
Pads, scenes, ambience, and the media library in one view.

![Main board](docs/screenshots/main-board.png)

### Edit mode
Assign clips, rename pads, pick colors, and bind hotkeys.

![Edit mode](docs/screenshots/edit-mode.png)

### Sound Grabber (YouTube)
Paste a YouTube URL and download audio with live progress via built-in yt-dlp.

![Sound Grabber YouTube download](docs/screenshots/sound-grabber-youtube.png)

### Scene widget
Always-on-top mini board — compact or extended with pad triggers.

| Compact | Extended |
|---|---|
| ![Compact scene widget](docs/screenshots/widget-compact.png) | ![Extended scene widget](docs/screenshots/widget-extended.png) |

### Options
Language, output device, media folder, profiles, and About.

![Options](docs/screenshots/options.png)

## Languages

| | Language |
|---|---|
| 🇬🇧 | English |
| 🇸🇪 | Svenska |
| 🇩🇪 | Deutsch |
| 🇳🇱 | Nederlands |
| 🇫🇷 | Français |
| 🇪🇸 | Español |
| 🇮🇹 | Italiano |

## Features

### Pads & grid
- Click pads to play; hold to retrigger
- Resizable grid (starts 3×3; add/remove rows and columns up to 8×8)
- Per-pad volume (up to 200%) and master SFX volume with a live level meter
- **Stop SFX** stops one-shots only (ambience keeps running)

### Edit mode
- Assign or clear clips on pads; drag from the media library
- Import local audio (optional rename; can move files into the media folder)
- Rename pad labels without renaming audio files
- Per-pad pastel colors, clear color, or randomize unique colors for the scene
- Bind a key or modifier combo (`Ctrl` / `Alt` / `Shift` + key) per pad

### Scenes
- Multiple scenes, each with its own pads, clips, hotkeys, and colors
- Add, rename, remove, and color scene tabs
- Shared scene-cycle keybind (cycles first → last → first)
- Only the active scene’s pad hotkeys fire

### Ambience
- Separate looping atmosphere tracks (independent of SFX)
- Per-track play / pause / stop, volume, and time display
- Ambience master volume and stop-all, with soft fades

### Media library
- Folder tree of clips in your media folder
- Filter, refresh, open in Explorer
- Create / delete folders and files; drag to reorganize
- Choose a custom media folder, open it, or reset to default

### Sound Grabber
- Search phrase + suggested SFX sites (scan or browse)
- Paste a page URL and scan for downloadable audio
- Preview, queue, and download into the media folder
- YouTube / URL audio via built-in **yt-dlp** (auto-installs on first use, with progress / ETA)

### Hotkeys & scene widget
- In-app pad and scene-cycle hotkeys
- Global hotkeys while the main window is unfocused
- Optional always-on-top scene widget with mini-pads, zoom, and flash feedback

### Profiles & options
- Save / load named profiles for different setups
- Quit prompt to update, save as, or discard changes
- Remembers window size and widget position per profile
- Audio output device selection (e.g. Voicemeeter)
- About section with author and GitHub links

## Stack

| Layer | Choice |
|---|---|
| Desktop shell | Electron |
| UI | React 19 + TypeScript |
| Bundler | Vite |
| Packaging | electron-builder (Windows NSIS + portable `.exe`) |
| Audio | Web Audio / HTMLAudioElement |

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

Artifacts land in `release/` (installer + portable exe). Published builds are attached to [GitHub Releases](https://github.com/alexanderjackalmgren/ez-soundboard/releases).

## Versioning

See [VERSIONING.md](./VERSIONING.md) and [CHANGELOG.md](./CHANGELOG.md).

```bash
npm run version:patch
npm run version:minor
npm run version:major
npm run changelog:add -- "Describe change"
npm run release:check
```

## Author

[Alexander Jack Almgren](https://github.com/alexanderjackalmgren) · [Repository](https://github.com/alexanderjackalmgren/ez-soundboard)
