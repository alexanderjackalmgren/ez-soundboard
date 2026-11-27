# Changelog

All notable changes to EZ Soundboard are documented here.

Versioning:
- **patch** (`0.0.x`) — minor changes
- **minor** (`0.x.0`) — medium changes (push required)
- **major** (`x.0.0`) — major changes (push required)

## [0.0.1] — 2026-11-27

### Added
- Initial Electron + Vite + React + TypeScript desktop scaffold
- Sound pads with mouse click triggers and numpad hotkeys
- Per-clip volume and master volume controls
- Local file import and HTTP(S) audio URL download into app data
- Persistent board state (`board.json`) in user data
- Windows packaging via electron-builder (NSIS installer + portable exe)
- Version tooling: `version:patch|minor|major`, `changelog:add`, `release:check`
