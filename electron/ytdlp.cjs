/**
 * yt-dlp helper: ensure binary under userData/tools, download audio into media folder.
 */
const { app } = require('electron')
const path = require('path')
const fs = require('fs')
const https = require('https')
const http = require('http')
const { spawn, execFile } = require('child_process')
const { randomUUID } = require('crypto')

const YTDLP_LATEST = {
  win32: {
    x64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp.exe',
    arm64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_arm64.exe',
    ia32: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_x86.exe',
  },
  darwin: {
    // Universal macOS binary
    x64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos',
    arm64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp_macos',
  },
  linux: {
    x64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp',
    arm64: 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp',
  },
}

function toolsDir() {
  return path.join(app.getPath('userData'), 'tools')
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true })
}

function ytDlpBinaryName() {
  return process.platform === 'win32' ? 'yt-dlp.exe' : 'yt-dlp'
}

function ytDlpPath() {
  return path.join(toolsDir(), ytDlpBinaryName())
}

function ffmpegPath() {
  return path.join(toolsDir(), process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
}

function resolveYtDlpDownloadUrl() {
  const plat = YTDLP_LATEST[process.platform]
  if (!plat) return null
  const arch = process.arch === 'arm64' ? 'arm64' : process.arch === 'ia32' ? 'ia32' : 'x64'
  return plat[arch] || plat.x64 || null
}

function downloadToFile(url, destPath, redirectsLeft = 8) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    const file = fs.createWriteStream(destPath)
    const request = client.get(
      url,
      {
        headers: {
          'User-Agent': 'EZ-Soundboard',
          Accept: '*/*',
        },
      },
      (response) => {
        if (
          response.statusCode &&
          response.statusCode >= 300 &&
          response.statusCode < 400 &&
          response.headers.location &&
          redirectsLeft > 0
        ) {
          file.close()
          try {
            fs.unlinkSync(destPath)
          } catch {
            // ignore
          }
          const next = new URL(response.headers.location, url).href
          downloadToFile(next, destPath, redirectsLeft - 1).then(resolve).catch(reject)
          return
        }
        if (response.statusCode !== 200) {
          file.close()
          try {
            fs.unlinkSync(destPath)
          } catch {
            // ignore
          }
          reject(new Error(`Download failed (${response.statusCode}) for ${url}`))
          return
        }
        response.pipe(file)
        file.on('finish', () => file.close(() => resolve(destPath)))
      },
    )
    request.on('error', (err) => {
      file.close()
      try {
        if (fs.existsSync(destPath)) fs.unlinkSync(destPath)
      } catch {
        // ignore
      }
      reject(err)
    })
  })
}

function runProcess(command, args, opts = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true,
      ...opts,
    })
    let stdout = ''
    let stderr = ''
    child.stdout?.on('data', (chunk) => {
      stdout += chunk.toString()
    })
    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString()
    })
    child.on('error', reject)
    child.on('close', (code) => {
      if (code === 0) resolve({ stdout, stderr })
      else {
        const detail = (stderr || stdout || '').trim()
        reject(new Error(detail || `${path.basename(command)} exited with code ${code}`))
      }
    })
  })
}

function whichOnPath(bin) {
  return new Promise((resolve) => {
    const cmd = process.platform === 'win32' ? 'where' : 'which'
    execFile(cmd, [bin], { windowsHide: true }, (err, stdout) => {
      if (err || !stdout) {
        resolve(null)
        return
      }
      const first = stdout
        .toString()
        .split(/\r?\n/)
        .map((line) => line.trim())
        .find(Boolean)
      resolve(first || null)
    })
  })
}

async function resolveFfmpegDir() {
  if (fs.existsSync(ffmpegPath())) return toolsDir()
  const onPath = await whichOnPath(process.platform === 'win32' ? 'ffmpeg.exe' : 'ffmpeg')
  if (onPath) return path.dirname(onPath)
  return null
}

/** Prefer local tools/ or PATH ffmpeg for mp3 extract; otherwise yt-dlp keeps native audio. */
async function ensureFfmpeg() {
  return resolveFfmpegDir()
}

async function ensureYtDlp() {
  const dest = ytDlpPath()
  if (fs.existsSync(dest)) return dest

  const url = resolveYtDlpDownloadUrl()
  if (!url) throw new Error(`yt-dlp auto-install is not supported on ${process.platform}/${process.arch}`)

  ensureDir(toolsDir())
  const tmp = `${dest}.download`
  await downloadToFile(url, tmp)
  try {
    if (fs.existsSync(dest)) fs.unlinkSync(dest)
  } catch {
    // ignore
  }
  fs.renameSync(tmp, dest)
  if (process.platform !== 'win32') {
    try {
      fs.chmodSync(dest, 0o755)
    } catch {
      // ignore
    }
  }
  return dest
}

function getStatus() {
  const installed = fs.existsSync(ytDlpPath())
  const ffmpegLocal = fs.existsSync(ffmpegPath())
  return {
    installed,
    path: installed ? ytDlpPath() : null,
    toolsDir: toolsDir(),
    ffmpeg: ffmpegLocal,
  }
}

function sanitizeName(value) {
  return String(value || '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
}

async function fetchTitle(ytdlp, url) {
  try {
    const { stdout } = await runProcess(ytdlp, [
      '--no-playlist',
      '--skip-download',
      '--print',
      '%(title)s',
      url,
    ])
    const line = stdout
      .split(/\r?\n/)
      .map((part) => part.trim())
      .find(Boolean)
    return line || null
  } catch {
    return null
  }
}

function findDownloadedAudio(dir) {
  const files = fs.readdirSync(dir)
  const hit = files.find((name) =>
    /\.(mp3|m4a|ogg|wav|aac|flac|webm|opus)$/i.test(name),
  )
  return hit ? path.join(dir, hit) : null
}

/**
 * @param {string} pageUrl
 * @param {string | null | undefined} preferredName
 * @param {{ mediaDir: string, mediaUrl: (filePath: string) => string }} deps
 */
async function downloadAudio(pageUrl, preferredName, deps) {
  if (typeof pageUrl !== 'string' || !/^https?:\/\//i.test(pageUrl.trim())) {
    throw new Error('Enter a valid http(s) URL')
  }
  const url = pageUrl.trim()
  const ytdlp = await ensureYtDlp()
  let ffmpegDir = null
  try {
    ffmpegDir = await ensureFfmpeg()
  } catch (err) {
    console.warn('ffmpeg install skipped/failed', err)
    ffmpegDir = await resolveFfmpegDir()
  }

  const title = sanitizeName(preferredName) || sanitizeName(await fetchTitle(ytdlp, url)) || 'clip'
  const tmpDir = path.join(app.getPath('temp'), `ez-ytdlp-${randomUUID()}`)
  ensureDir(tmpDir)
  const outTemplate = path.join(tmpDir, 'audio.%(ext)s')

  /** @type {string[]} */
  const args = ['--no-playlist', '--no-mtime', '-o', outTemplate]
  if (ffmpegDir) {
    args.push('--ffmpeg-location', ffmpegDir, '-x', '--audio-format', 'mp3', '--audio-quality', '0')
  } else {
    args.push('-f', 'bestaudio/best')
  }
  args.push(url)

  try {
    await runProcess(ytdlp, args, { cwd: tmpDir })
  } catch (err) {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    } catch {
      // ignore
    }
    throw err
  }

  const downloadedPath = findDownloadedAudio(tmpDir)
  if (!downloadedPath) {
    try {
      fs.rmSync(tmpDir, { recursive: true, force: true })
    } catch {
      // ignore
    }
    throw new Error('yt-dlp finished but no audio file was found')
  }

  const ext = path.extname(downloadedPath) || (ffmpegDir ? '.mp3' : '.m4a')
  ensureDir(deps.mediaDir)
  const dest = path.join(deps.mediaDir, `${Date.now()}-${title}${ext}`)
  fs.renameSync(downloadedPath, dest)

  try {
    fs.rmSync(tmpDir, { recursive: true, force: true })
  } catch {
    // ignore
  }

  return {
    name: title,
    filePath: dest,
    fileUrl: deps.mediaUrl(dest),
    source: 'url',
    sourceUrl: url,
  }
}

module.exports = {
  toolsDir,
  ytDlpPath,
  getStatus,
  ensureYtDlp,
  ensureFfmpeg,
  downloadAudio,
}
