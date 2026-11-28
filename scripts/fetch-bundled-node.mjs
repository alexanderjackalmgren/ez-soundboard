#!/usr/bin/env node
/**
 * Download an official Node.js win-x64 binary for packaging with the Discord relay.
 * Output: vendor/node-win-x64/node.exe (+ VERSION marker)
 */
import { createWriteStream, existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execSync } from 'node:child_process'
import { pipeline } from 'node:stream/promises'
import https from 'node:https'

/** Pin to Node 22 LTS — matches @discordjs/opus prebuild range (Node 22+). */
const NODE_VERSION = '22.21.1'
const PLATFORM = 'win-x64'
const DIST_BASE = `https://nodejs.org/dist/v${NODE_VERSION}`

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(root, 'vendor', 'node-win-x64')
const markerPath = join(outDir, 'VERSION')
const nodeExe = join(outDir, 'node.exe')

function download(url, dest) {
  return new Promise((resolvePromise, reject) => {
    const follow = (current) => {
      https
        .get(current, (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            res.resume()
            follow(res.headers.location)
            return
          }
          if (res.statusCode !== 200) {
            reject(new Error(`GET ${current} → ${res.statusCode}`))
            res.resume()
            return
          }
          const file = createWriteStream(dest)
          pipeline(res, file).then(resolvePromise).catch(reject)
        })
        .on('error', reject)
    }
    follow(url)
  })
}

if (existsSync(nodeExe) && existsSync(markerPath)) {
  const pinned = readFileSync(markerPath, 'utf8').trim()
  if (pinned === NODE_VERSION) {
    console.log(`bundled Node v${NODE_VERSION} already present (${nodeExe})`)
    process.exit(0)
  }
}

mkdirSync(outDir, { recursive: true })
const tmpRoot = join(outDir, '_tmp')
rmSync(tmpRoot, { recursive: true, force: true })
mkdirSync(tmpRoot, { recursive: true })

const zipName = `node-v${NODE_VERSION}-${PLATFORM}.zip`
const zipUrl = `${DIST_BASE}/${zipName}`
const zipPath = join(tmpRoot, zipName)

console.log(`Downloading ${zipUrl}`)
await download(zipUrl, zipPath)

const extractDir = join(tmpRoot, 'extract')
mkdirSync(extractDir, { recursive: true })
console.log('Extracting…')
execSync(
  `powershell -NoProfile -Command "Expand-Archive -LiteralPath '${zipPath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force"`,
  { stdio: 'inherit' },
)

const extractedExe = join(extractDir, `node-v${NODE_VERSION}-${PLATFORM}`, 'node.exe')
if (!existsSync(extractedExe)) {
  console.error(`Expected ${extractedExe} after extract`)
  process.exit(1)
}

rmSync(nodeExe, { force: true })
renameSync(extractedExe, nodeExe)
writeFileSync(markerPath, `${NODE_VERSION}\n`, 'utf8')
rmSync(tmpRoot, { recursive: true, force: true })

console.log(`bundled Node v${NODE_VERSION} → ${nodeExe}`)
