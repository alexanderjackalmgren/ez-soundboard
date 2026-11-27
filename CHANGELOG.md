# Changelog

All notable changes to EZ Soundboard are documented here.

Versioning:
- **patch** (`0.0.x`) — minor changes
- **minor** (`0.x.0`) — medium changes (push required)
- **major** (`x.0.0`) — major changes (push required)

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
