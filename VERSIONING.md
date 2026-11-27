# Versioning & changelog

EZ Soundboard uses **SemVer** starting at **0.0.1**.

| Change level | SemVer bump | Script | Git push |
|---|---|---|---|
| Minor (small fixes/tweaks) | patch `0.0.x` (`..1`) | `npm run version:patch` | optional |
| Medium (features, scaffold slices) | minor `0.x.0` (`.1`) | `npm run version:minor` | **required** |
| Major (breaking / large redesign) | major `x.0.0` (`1`) | `npm run version:major` | **required** |

## Commands

```bash
# Show current version
npm run version:show

# Bump + prepend CHANGELOG entry
npm run version:patch -- --message "Fix numpad Enter mapping"
npm run version:minor -- --message "Add playlist export"
npm run version:major -- --message "Replace board storage format"

# Append a bullet under [Unreleased]
npm run changelog:add -- --section Fixed "Stop-all clears overlapping clones"

# Verify package version has a matching CHANGELOG section
npm run release:check
```

## Workflow

1. Make the change.
2. Prefer `npm run changelog:add` while working (Unreleased).
3. When shipping, run the matching `version:*` script (it moves notes into a dated section if you pass `--message`, or adds a bump entry).
4. For **minor** or **major**, commit and **push** to GitHub.
5. Run `npm run release:check` before tagging or building installers.
