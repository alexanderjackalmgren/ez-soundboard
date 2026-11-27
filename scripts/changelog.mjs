#!/usr/bin/env node
/**
 * Append a bullet under the latest CHANGELOG section, or create Unreleased.
 *
 * Usage:
 *   node scripts/changelog.mjs "Fixed pad flash on rapid retrigger"
 *   node scripts/changelog.mjs --section Fixed "Stop-all now clears clones"
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const changelogPath = resolve(root, 'CHANGELOG.md')

const args = process.argv.slice(2)
let section = 'Changed'
let text = ''

if (args[0] === '--section' && args[1] && args[2]) {
  section = args[1]
  text = args.slice(2).join(' ')
} else {
  text = args.join(' ')
}

if (!text) {
  console.error('Usage: node scripts/changelog.mjs [--section Added|Changed|Fixed|Removed] "message"')
  process.exit(1)
}

const starter = `# Changelog

All notable changes to EZ Soundboard are documented here.

Versioning:
- **patch** (\`0.0.x\`) — minor changes
- **minor** (\`0.x.0\`) — medium changes (push required)
- **major** (\`x.0.0\`) — major changes (push required)

## [Unreleased]

### ${section}
- ${text}
`

if (!existsSync(changelogPath)) {
  writeFileSync(changelogPath, starter)
  console.log('Created CHANGELOG.md')
  process.exit(0)
}

let body = readFileSync(changelogPath, 'utf8')

if (!body.includes('## [Unreleased]')) {
  body = body.replace(
    /# Changelog\n/,
    `# Changelog\n\n## [Unreleased]\n\n### ${section}\n- ${text}\n\n`,
  )
  writeFileSync(changelogPath, body)
  console.log('Added Unreleased section')
  process.exit(0)
}

const sectionHeader = `### ${section}`
const unreleasedIdx = body.indexOf('## [Unreleased]')
const afterUnreleased = body.slice(unreleasedIdx)
const nextVersionIdx = afterUnreleased.indexOf('\n## [', 2)
const unreleasedBlock = nextVersionIdx === -1 ? afterUnreleased : afterUnreleased.slice(0, nextVersionIdx)
const rest = nextVersionIdx === -1 ? '' : afterUnreleased.slice(nextVersionIdx)

if (unreleasedBlock.includes(sectionHeader)) {
  const updatedUnreleased = unreleasedBlock.replace(
    sectionHeader,
    `${sectionHeader}\n- ${text}`,
  )
  body = `${body.slice(0, unreleasedIdx)}${updatedUnreleased}${rest}`
} else {
  const insertAt = unreleasedIdx + '## [Unreleased]\n'.length
  body = `${body.slice(0, insertAt)}\n${sectionHeader}\n- ${text}\n${body.slice(insertAt)}`
}

writeFileSync(changelogPath, body)
console.log(`Added to [Unreleased] / ${section}`)
