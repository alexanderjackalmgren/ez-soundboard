# EZ Soundboard

Desktop soundboard for tabletop and party sessions. Load local or web audio, set volumes, and fire clips with the mouse or hotkeys.

![Electron.js](https://img.shields.io/badge/Electron-191970?style=for-the-badge&logo=Electron&logoColor=white)
![React](https://img.shields.io/badge/react-%2320232a.svg?style=for-the-badge&logo=react&logoColor=%2361DAFB)
![TypeScript](https://img.shields.io/badge/typescript-%23007ACC.svg?style=for-the-badge&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/vite-%23646CFF.svg?style=for-the-badge&logo=vite&logoColor=white)
![Discord](https://img.shields.io/badge/Discord-%235865F2.svg?style=for-the-badge&logo=discord&logoColor=white)
![NodeJS](https://img.shields.io/badge/node.js-6DA55F?style=for-the-badge&logo=node.js&logoColor=white)
![Windows](https://img.shields.io/badge/Windows-0078D6?style=for-the-badge&logo=windows&logoColor=white)
![Cursor](https://img.shields.io/badge/Cursor-000000?style=for-the-badge&logo=cursor&logoColor=white)

**Latest release:** [v1.2.0](https://github.com/alexanderjackalmgren/ez-soundboard/releases/tag/v1.2.0)

| Download | File |
|---|---|
| Portable (no install) | [`EZ Soundboard-1.2.0-portable-win-x64.exe`](https://github.com/alexanderjackalmgren/ez-soundboard/releases/download/v1.2.0/EZ.Soundboard-1.2.0-portable-win-x64.exe) |
| Installer | [`EZ Soundboard-Setup-1.2.0-win-x64.exe`](https://github.com/alexanderjackalmgren/ez-soundboard/releases/download/v1.2.0/EZ.Soundboard-Setup-1.2.0-win-x64.exe) |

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

### Discord (online D&D)
- Toolbar → **Connect Discord** (dedicated panel; not under Options)
- **Local bot relay** runs on your PC only (`127.0.0.1`) — no public server to maintain
- Guided setup + link to the full [Discord setup guide](docs/discord-setup.md)
- Credentials stored encrypted with OS safe storage; relay auto-starts when configured
- Invite the bot once to the campaign server
- Connect, join a voice channel, then **Join my voice channel**
- You keep talking on your normal Discord user; the bot plays pads and ambience
- **Audio funnel**: point any local app at a virtual cable and route that input into the bot mix
- One controller per server (Take over if someone else is connected)

## Online D&D on Discord

Step-by-step with screenshots: **[docs/discord-setup.md](docs/discord-setup.md)**  
(also linked from the in-app **Connect Discord** panel → **Full setup guide**).  
You create and paste credentials for **your own** Discord bot — there is no shared/cloud EZ bot.

1. Toolbar → **Connect Discord** → follow **Local bot relay** (create a Discord Application, copy the OAuth redirect, paste Client ID / Secret / Bot token → **Save & start relay**).
2. **Invite bot to server** (Connect + Speak), sit in the session voice channel, then **Connect Discord** → **Join my voice channel**.
3. Play the board as usual; players hear the bot in Discord while you talk on your own account.

**OPSEC:** the relay binds to loopback only. Nothing is opened to your LAN or the internet. Players never connect to your computer — they only use Discord. Do not change the bind address to `0.0.0.0`.

### Funnel any local app into Discord

1. Install a virtual cable (e.g. [VB-Audio Virtual Cable](https://vb-audio.com/Cable/)).
2. In the other app (or Windows sound settings), set its **playback** device to the cable’s output (e.g. “CABLE Input”).
3. In **Connect Discord** → **Audio funnel**: enable it and pick the cable’s **recording** device (e.g. “CABLE Output”).
4. Join Discord voice with the bot as usual — funnel audio mixes with pads/ambience.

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

Discord relay is started by the app after **Connect Discord** setup. For manual/dev:

```bash
cd discord-relay
cp .env.example .env   # fill Discord credentials; keep HOST=127.0.0.1
npm install
npm start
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
