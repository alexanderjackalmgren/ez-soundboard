import { execSync } from 'node:child_process'
import fs from 'node:fs'
import https from 'node:https'
import path from 'node:path'

const tag = process.argv[2]
if (!tag) throw new Error('Usage: node scripts/upload-release.mjs <tag>')

const version = tag.replace(/^v/, '')
const notes = process.argv[3] || `Release ${tag}`

const cred = execSync('git credential fill', {
  input: 'protocol=https\nhost=github.com\n',
  encoding: 'utf8',
})
const token = (cred.split(/\r?\n/).find((l) => l.startsWith('password=')) || '').slice(9)
if (!token) throw new Error('No GitHub token from git credential helper')

function request(method, url, body, extraHeaders = {}) {
  return new Promise((resolve, reject) => {
    const u = new URL(url)
    const headers = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'User-Agent': 'ez-soundboard-release',
      'X-GitHub-Api-Version': '2022-11-28',
      ...extraHeaders,
    }
    const req = https.request(
      {
        hostname: u.hostname,
        path: `${u.pathname}${u.search}`,
        method,
        headers,
      },
      (res) => {
        const chunks = []
        res.on('data', (c) => chunks.push(c))
        res.on('end', () => {
          const buf = Buffer.concat(chunks)
          const text = buf.toString('utf8')
          if (res.statusCode >= 300) {
            reject(new Error(`${method} ${url} -> ${res.statusCode} ${text.slice(0, 500)}`))
            return
          }
          resolve(text ? JSON.parse(text) : null)
        })
      },
    )
    req.on('error', reject)
    if (body) req.write(body)
    req.end()
  })
}

let release
try {
  release = await request(
    'GET',
    `https://api.github.com/repos/alexanderjackalmgren/ez-soundboard/releases/tags/${tag}`,
  )
  console.log('Found existing release', release.id)
} catch {
  const createBody = JSON.stringify({
    tag_name: tag,
    name: `EZ Soundboard ${tag}`,
    body: notes,
    draft: false,
    prerelease: false,
  })
  release = await request(
    'POST',
    'https://api.github.com/repos/alexanderjackalmgren/ez-soundboard/releases',
    createBody,
    {
      'Content-Type': 'application/json',
      'Content-Length': Buffer.byteLength(createBody),
    },
  )
  console.log('Created release', release.id)
}

for (const asset of release.assets || []) {
  console.log('Deleting', asset.name)
  await request(
    'DELETE',
    `https://api.github.com/repos/alexanderjackalmgren/ez-soundboard/releases/assets/${asset.id}`,
  )
}

const patch = JSON.stringify({
  tag_name: tag,
  name: `EZ Soundboard ${tag}`,
  body: notes,
  draft: false,
  prerelease: false,
})
await request(
  'PATCH',
  `https://api.github.com/repos/alexanderjackalmgren/ez-soundboard/releases/${release.id}`,
  patch,
  {
    'Content-Type': 'application/json',
    'Content-Length': Buffer.byteLength(patch),
  },
)

const files = [
  `EZ Soundboard-${version}-portable-win-x64.exe`,
  `EZ Soundboard-Setup-${version}-win-x64.exe`,
]

for (const name of files) {
  const bytes = fs.readFileSync(path.join('release', name))
  console.log(`Uploading ${name} (${(bytes.length / 1e6).toFixed(1)} MB)...`)
  const asset = await request(
    'POST',
    `https://uploads.github.com/repos/alexanderjackalmgren/ez-soundboard/releases/${release.id}/assets?name=${encodeURIComponent(name)}`,
    bytes,
    {
      'Content-Type': 'application/octet-stream',
      'Content-Length': bytes.length,
    },
  )
  console.log(' ->', asset.browser_download_url)
}

console.log(`DONE https://github.com/alexanderjackalmgren/ez-soundboard/releases/tag/${tag}`)
