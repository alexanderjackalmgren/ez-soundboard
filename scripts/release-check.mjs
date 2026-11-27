#!/usr/bin/env node
/**
 * Sanity checks before shipping a medium/major bump.
 */
import { readFileSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8'))
const changelogPath = resolve(root, 'CHANGELOG.md')

const errors = []

if (!/^\d+\.\d+\.\d+$/.test(pkg.version)) {
  errors.push(`package.json version is not semver: ${pkg.version}`)
}

if (!existsSync(changelogPath)) {
  errors.push('CHANGELOG.md is missing')
} else {
  const log = readFileSync(changelogPath, 'utf8')
  if (!log.includes(`## [${pkg.version}]`)) {
    errors.push(`CHANGELOG.md has no section for ${pkg.version}`)
  }
}

if (!existsSync(resolve(root, 'electron/main.cjs'))) {
  errors.push('electron/main.cjs missing')
}

if (!pkg.main) {
  errors.push('package.json missing "main" entry')
}

if (errors.length) {
  console.error('release-check failed:')
  for (const e of errors) console.error(`  - ${e}`)
  process.exit(1)
}

console.log(`release-check ok — v${pkg.version}`)
