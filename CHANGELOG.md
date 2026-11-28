# Changelog

All notable changes to EZ Soundboard are documented here.

Versioning:
- **patch** (`0.0.x`) — minor changes
- **minor** (`0.x.0`) — medium changes (push required)
- **major** (`x.0.0`) — major changes (push required)

## [1.2.0] — 2026-11-28

### Added
- Ship Discord voice funnel in Windows Setup/portable installers
- Bundled Node runtime for local Discord relay (clean Opus without system Node)
- Connect Discord panel, setup guide with screenshots, tech-stack README badges

### Fixed
- Discord transmit stutter/bitcrush via relay jitter prebuffer and real Node Opus

## [1.1.0] — 2026-11-28

### Added
- Local Discord voice funnel (experimental — source only; no installer/exe yet)
- Connect Discord toolbar panel (relay setup, OAuth, join/mute, audio funnel)
- Loopback-only discord-relay with encrypted credential storage
- Setup guide: `docs/discord-setup.md`

### Fixed
- Discord transmit stutter/bitcrush via relay jitter prebuffer and system Node Opus

## [1.0.2] — 2026-11-28

### Changed
- Hold-to-retrigger on scene widget mini-pads

## [1.0.1] — 2026-11-27

### Changed
- Add About credits and Windows app icon
- Keep portable media folder and app data next to the `.exe` (not under temp)

### Fixed
- Portable build defaulted media to the temp unpack directory

## [1.0.0] — 2026-11-27

### Changed
- First stable release for desktop handoff

## [0.22.9] — 2026-11-27

### Changed
- Add edit-mode pad rename without changing audio files

## [0.22.8] — 2026-11-27

### Changed
- Add German, Dutch, French, Spanish, and Italian UI languages

## [0.22.7] — 2026-11-27

### Changed
- Keep Sound Grabber search examples in English

## [0.22.6] — 2026-11-27

### Changed
- Add play/pause/stop and time counter to ambience tracks

## [0.22.5] — 2026-11-27

### Changed
- Show live yt-dlp download progress in Sound Grabber

## [0.22.4] — 2026-11-27

### Changed
- Compact the top toolbar and ambience header

## [0.22.3] — 2026-11-27

### Changed
- Move scene tabs and bind key above the media library

## [0.22.2] — 2026-11-27

### Changed
- Expand main pad grid to fill available window space

## [0.22.1] — 2026-11-27

### Changed
- Add unique-per-scene pad color randomizer

## [0.22.0] — 2026-11-27

### Changed
- Add folder tree to media library with create delete and move

## [0.21.0] — 2026-11-27

### Changed
- Bake yt-dlp into Sound Grabber with auto-install and named saves

## [0.20.0] — 2026-11-27

### Changed
- Media library, output device, ambience fades, centered profiles, hold-to-repeat

## [0.19.5] — 2026-11-27

### Changed
- Add preview volume slider to Sound Grabber

## [0.19.4] — 2026-11-27

### Changed
- Move Sound Grabber URL scan above browse-only sites

## [0.19.3] — 2026-11-27

### Changed
- Clarify Sound Grabber UI with YouTube and media folder actions

## [0.19.2] — 2026-11-27

### Changed
- Add search phrase to Sound Grabber site queries

## [0.19.1] — 2026-11-27

### Changed
- Add more grabber scan hosts and browse-only source suggestions

## [0.19.0] — 2026-11-27

### Changed
- Teach Sound Grabber more SFX hosts plus suggested source chips

## [0.18.2] — 2026-11-27

### Changed
- Recognize Zedge signed dw.zobj.net download URLs in Sound Grabber

## [0.18.1] — 2026-11-27

### Changed
- Recognize Myinstants-style relative MP3 paths in Sound Grabber

## [0.18.0] — 2026-11-27

### Changed
- Sound Grabber: scan pages, preview samples, queue downloads to media folder

## [0.17.3] — 2026-11-27

### Changed
- Use Profile 1 as default profile name placeholder

## [0.17.2] — 2026-11-27

### Changed
- Use in-app profile name dialog instead of window.prompt

## [0.17.1] — 2026-11-27

### Changed
- Add New profile button next to Save

## [0.17.0] — 2026-11-27

### Changed
- Add profile editor with rename and remove

## [0.16.0] — 2026-11-27

### Changed
- Always-on extended widget with open pads and trigger sweep

## [0.15.3] — 2026-11-27

### Changed
- Restore reliable pad playback via HTMLAudio with Web Audio boost fallback

## [0.15.2] — 2026-11-27

### Changed
- Grow scene widget width with zoom

## [0.15.1] — 2026-11-27

### Changed
- Prompt for profile name when saving

## [0.15.0] — 2026-11-27

### Changed
- Scene widget zoom in/out for larger mini pads and pad text

## [0.14.0] — 2026-11-27

### Added
- Prompt to save or update profile on app quit

## [0.13.0] — 2026-11-27

### Changed
- Remember main window size per profile

## [0.12.1] — 2026-11-27

### Changed
- Add subtle text shadow on scene widget mini pad labels

## [0.12.0] — 2026-11-27

### Changed
- Remember scene widget position per profile

## [0.11.1] — 2026-11-27

### Changed
- Keep modal backdrop from picking up button hover styles

## [0.11.0] — 2026-11-27

### Added
- Pad volume boost up to 200% (slider centered at 100% on first import)
- Widget reflects scene and pad pastel colors

## [0.10.2] — 2026-11-27

### Changed
- Fix pad color picker clipping and strengthen pad tint

## [0.10.1] — 2026-11-27

### Changed
- Show scene-cycle keybind pill on widget

## [0.10.0] — 2026-11-27

### Added
- Pastel color swatches for pads and scene tabs in edit mode
- Scene-cycle keybind pill on the floating widget

## [0.9.5] — 2026-11-27

### Changed
- Use soft linear scene-name transition on widget

## [0.9.4] — 2026-11-27

### Changed
- Remove footer hint copy

## [0.9.3] — 2026-11-27

### Changed
- Fix dial scroll, in-app hotkeys, and media folder prompt overlay

## [0.9.2] — 2026-11-27

### Changed
- Prompt to choose media folder before first import

## [0.9.1] — 2026-11-27

### Changed
- Slide-up arrow toggle for extended scene widget

## [0.9.0] — 2026-11-27

### Added
- Extended scene widget option with tiny buttons to trigger active-scene pads

## [0.8.1] — 2026-11-27

### Changed
- Simplify scene widget: drop index and help tooltip

## [0.8.0] — 2026-11-27

### Added
- Choose / reset media folder from Options
- Save / Load profile controls on the toolbar next to Options
- Dial-style scene scroll animation on the always-on-top widget

### Changed
- Scene widget is visible by default

## [0.7.1] — 2026-11-27

### Fixed
- Scene widget no longer steals focus on scene switch (non-focusable + showInactive)
- Global hotkeys stay armed whenever the main window is unfocused

## [0.7.0] — 2026-11-27

### Added
- Global hotkeys when the app is unfocused (Electron)
- Saveable profiles for different DnD scenarios (Options)
- Import dialog: rename clip/button and optionally move file into the media folder
- Open media folder from Options

### Fixed
- Volume sliders no longer keep focus and block pad hotkeys
- Stop SFX stops triggered one-shots and leaves ambience running

## [0.6.0] — 2026-11-27

### Fixed
- Clip/ambience playback in Electron (custom `ezsound://` media protocol — `file://` was blocked from the Vite UI origin)

### Changed
- Ambience rows are compact with a short volume slider and smaller controls

## [0.5.3] — 2026-11-27

### Changed
- Clarify ambience section description copy

## [0.5.2] — 2026-11-27

### Changed
- Square up pad buttons with 1:1 aspect ratio

## [0.5.1] — 2026-11-27

### Changed
- Rename scene Bind cycle label to Bind key

## [0.5.0] — 2026-11-27

### Added
- Pad binds accept modifier combos (`Ctrl`/`Alt`/`Shift` + key), e.g. `Ctrl+Num1`

### Changed
- Default pad keys remain plain numpad (`Num1`–`Num9`); bind capture stores the full combo string

## [0.4.0] — 2026-11-27

### Changed
- One scene cycle keybind advances first → last → first (no longer per-scene switch binds)
- Board schema v5 (`sceneCycleCombo`); legacy per-scene combos migrate to the shared cycle bind

## [0.3.5] — 2026-11-27

### Changed
- Scene tabs include a ✎ pen for inline rename (Enter/blur saves, Esc cancels); removed the separate scene-name field
- Active scene shows a compact × to remove it when more than one scene exists

## [0.3.4] — 2026-11-27

### Changed
- Tighten spacing between scene bind switch and scene tabs

## [0.3.3] — 2026-11-27

### Changed
- Move scene bind switch to its own row above scene tabs

## [0.3.2] — 2026-11-27

### Changed
- Scene bind-switch control sits top-left ahead of the scene tabs
- Edit button stays centered above the pad grid as columns/rows change

## [0.3.1] — 2026-11-27

### Added
- `−` controls to remove the last row or column (minimum 1×1); assigned clips on removed pads are cleaned up

## [0.3.0] — 2026-11-27

### Added
- Scene tabs with independent pad grids/hotkeys (only the active scene fires)
- Per-scene key-combo binding to switch scenes
- Always-on-top scene indicator widget (toggle in Options)
- Ambience section for long looping atmosphere tracks with separate master volume

### Changed
- Board schema v4 (`scenes`, `ambience`, widget preference); older boards migrate into Scene 1
- Stop control stops SFX only; ambience has its own stop

## [0.2.1] — 2026-11-27

### Changed
- Remove theme-agnostic copy; keep standard dark UI wording

## [0.2.0] — 2026-11-27

### Added
- `+` control to the right of the grid to add a column
- `+` control under the grid to add a row (max 8×8)
- Edit-mode ⌨ bind icon to capture any keyboard key per pad (Esc cancels; Unbind clears)

### Changed
- Board schema v3: flexible `rows`/`cols` with stable pad ids; older boards migrate on load
- Hotkeys stored as `KeyboardEvent.code` (legacy numpad labels still accepted)

## [0.1.0] — 2026-11-27

### Added
- Options panel with English / Svenska localization
- Fixed 3×3 numpad-style pad grid
- Edit (✎) mode to assign local audio by clicking a pad
- Per-pad volume slider under assigned clips
- Master clip-level meter with green / orange / red ranges

### Changed
- Board storage schema v2 (`pads` instead of free-form `clips`); v1 boards migrate on load
- Toolbar simplified around Options, Stop all, master + meter

## [0.0.1] — 2026-11-27

### Added
- Initial Electron + Vite + React + TypeScript desktop scaffold
- Sound pads with mouse click triggers and numpad hotkeys
- Per-clip volume and master volume controls
- Local file import and HTTP(S) audio URL download into app data
- Persistent board state (`board.json`) in user data
- Windows packaging via electron-builder (NSIS installer + portable exe)
- Version tooling: `version:patch|minor|major`, `changelog:add`, `release:check`
