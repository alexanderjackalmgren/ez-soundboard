#!/usr/bin/env node
/**
 * SemVer bump aligned to project change levels:
 *   patch (..1)  — minor / small changes
 *   minor (.1)   — medium changes  → also requires git push
 *   major (1)    — major changes   → also requires git push
 *
 * Usage:
 *   node scripts/bump-version.mjs --show
 *   node scripts/bump-version.mjs patch|minor|major [--message "summary"]
 *   node scripts/bump-version.mjs patch|minor|major --dry-run
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkgPath = resolve(root, 'package.json')
const changelogPath = resolve(root, 'CHANGELOG.md')

const args = process.argv.slice(2)
const show = args.includes('--show')
const dryRun = args.includes('--dry-run')
const level = args.find((a) => ['patch', 'minor', 'major'].includes(a))
const msgIdx = args.indexOf('--message')
const message = msgIdx >= 0 ? args[msgIdx + 1] : null

function parseVersion(v) {
  const m = /^(\d+)\.(\d+)\.(\d+)$/.exec(v)
  if (!m) throw new Error(`Invalid version: ${v}`)
  return { major: Number(m[1]), minor: Number(m[2]), patch: Number(m[3]) }
}

function formatVersion({ major, minor, patch }) {
  return `${major}.${minor}.${patch}`
}

function bump(version, kind) {
  const v = parseVersion(version)
  if (kind === 'major') return formatVersion({ major: v.major + 1, minor: 0, patch: 0 })
  if (kind === 'minor') return formatVersion({ major: v.major, minor: v.minor + 1, patch: 0 })
  return formatVersion({ major: v.major, minor: v.minor, patch: v.patch + 1 })
}

function today() {
  return new Date().toISOString().slice(0, 10)
}

function ensureChangelogHeader(text) {
  if (text.trim()) return text
  return `# Changelog

All notable changes to EZ Soundboard are documented here.

Versioning:
- **patch** (\`0.0.x\`) — minor changes
- **minor** (\`0.x.0\`) — medium changes (push required)
- **major** (\`x.0.0\`) — major changes (push required)

`
}

function prependChangelog(current, version, summary) {
  const body = ensureChangelogHeader(current)
  const entry = `## [${version}] — ${today()}

### ${summary ? 'Changed' : 'Added'}
- ${summary || 'Version bump'}

`
  const marker = '\n## ['
  const idx = body.indexOf(marker)
  if (idx !== -1) {
    return `${body.slice(0, idx)}\n${entry}${body.slice(idx + 1)}`
  }
  return `${body.trimEnd()}\n\n${entry}`
}

const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))

if (show) {
  console.log(pkg.version)
  process.exit(0)
}

if (!level) {
  console.error('Usage: node scripts/bump-version.mjs patch|minor|major [--message "…"] [--dry-run]')
  console.error('       node scripts/bump-version.mjs --show')
  process.exit(1)
}

const next = bump(pkg.version, level)
const pushRequired = level === 'minor' || level === 'major'

console.log(`${pkg.version} → ${next} (${level})${pushRequired ? ' [push required]' : ''}`)

if (dryRun) process.exit(0)

pkg.version = next
writeFileSync(pkgPath, `${JSON.stringify(pkg, null, 2)}\n`)

let changelog = ''
try {
  changelog = readFileSync(changelogPath, 'utf8')
} catch {
  changelog = ''
}
writeFileSync(changelogPath, prependChangelog(changelog, next, message))

console.log(`Updated package.json and CHANGELOG.md`)
if (pushRequired) {
  console.log('Reminder: medium/major changes should be committed and pushed.')
}
