const { app, BrowserWindow, ipcMain, dialog, shell, protocol, net } = require('electron')
const path = require('path')
const fs = require('fs')
const https = require('https')
const http = require('http')
const { pathToFileURL } = require('url')

const isDev = !app.isPackaged

/** @type {BrowserWindow | null} */
let mainWindow = null
/** @type {BrowserWindow | null} */
let widgetWindow = null

/** @type {{ visible: boolean, sceneName: string, sceneIndex: number, sceneCount: number }} */
let widgetInfo = {
  visible: false,
  sceneName: 'Scene 1',
  sceneIndex: 0,
  sceneCount: 1,
}

// Allow media from our custom protocol while the UI is served from http://localhost (Vite)
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'ezsound',
    privileges: {
      standard: true,
      secure: true,
      supportFetchAPI: true,
      stream: true,
      bypassCSP: true,
    },
  },
])

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required')

function getUserDataPath(...segments) {
  return path.join(app.getPath('userData'), ...segments)
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

function clipsDir() {
  return getUserDataPath('clips')
}

function assertInsideClips(filePath) {
  const resolved = path.resolve(filePath)
  const root = path.resolve(clipsDir())
  const rel = path.relative(root, resolved)
  if (rel.startsWith('..') || path.isAbsolute(rel)) {
    throw new Error('Refusing path outside clips directory')
  }
  return resolved
}

/** Playable URL for renderer (works with Vite http origin). */
function mediaUrl(filePath) {
  return `ezsound://media/?path=${encodeURIComponent(filePath)}`
}

function rewriteClipUrls(board) {
  if (!board || typeof board !== 'object') return board
  if (Array.isArray(board.scenes)) {
    for (const scene of board.scenes) {
      if (!Array.isArray(scene.pads)) continue
      for (const pad of scene.pads) {
        if (pad?.clip?.filePath) pad.clip.fileUrl = mediaUrl(pad.clip.filePath)
      }
    }
  }
  if (Array.isArray(board.ambience)) {
    for (const track of board.ambience) {
      if (track?.filePath) track.fileUrl = mediaUrl(track.filePath)
    }
  }
  // Legacy flat pads
  if (Array.isArray(board.pads)) {
    for (const pad of board.pads) {
      if (pad?.clip?.filePath) pad.clip.fileUrl = mediaUrl(pad.clip.filePath)
    }
  }
  return board
}

function loadAppUrl(win, hash) {
  if (isDev) {
    const base = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173'
    win.loadURL(`${base}${hash || ''}`)
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'), {
      hash: hash ? hash.replace(/^#/, '') : undefined,
    })
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 780,
    minWidth: 800,
    minHeight: 560,
    title: 'EZ Soundboard',
    backgroundColor: '#1a1a1a',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  loadAppUrl(mainWindow, '')
  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  }

  mainWindow.on('closed', () => {
    mainWindow = null
    if (widgetWindow && !widgetWindow.isDestroyed()) {
      widgetWindow.close()
    }
  })
}

function createWidgetWindow() {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.show()
    widgetWindow.moveTop()
    return widgetWindow
  }

  widgetWindow = new BrowserWindow({
    width: 220,
    height: 72,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    show: false,
    backgroundColor: '#1a1a1a',
    title: 'EZ Scene',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  })

  loadAppUrl(widgetWindow, '#widget')
  widgetWindow.setAlwaysOnTop(true, 'screen-saver')
  widgetWindow.once('ready-to-show', () => {
    if (widgetWindow && !widgetWindow.isDestroyed()) {
      widgetWindow.showInactive()
      widgetWindow.webContents.send('widget:info', widgetInfo)
    }
  })

  widgetWindow.on('closed', () => {
    widgetWindow = null
  })

  return widgetWindow
}

function setWidgetVisible(visible) {
  widgetInfo = { ...widgetInfo, visible }
  if (visible) {
    createWidgetWindow()
  } else if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.close()
    widgetWindow = null
  }
}

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    const file = fs.createWriteStream(destPath)

    const request = client.get(url, (response) => {
      if (response.statusCode && response.statusCode >= 300 && response.statusCode < 400 && response.headers.location) {
        file.close()
        fs.unlinkSync(destPath)
        downloadFile(response.headers.location, destPath).then(resolve).catch(reject)
        return
      }

      if (response.statusCode !== 200) {
        file.close()
        fs.unlinkSync(destPath)
        reject(new Error(`Download failed with status ${response.statusCode}`))
        return
      }

      response.pipe(file)
      file.on('finish', () => {
        file.close(() => resolve(destPath))
      })
    })

    request.on('error', (err) => {
      file.close()
      if (fs.existsSync(destPath)) fs.unlinkSync(destPath)
      reject(err)
    })
  })
}

app.whenReady().then(() => {
  ensureDir(clipsDir())

  protocol.handle('ezsound', (request) => {
    try {
      const parsed = new URL(request.url)
      const filePath = parsed.searchParams.get('path')
      if (!filePath) return new Response('Missing path', { status: 400 })
      const resolved = assertInsideClips(filePath)
      if (!fs.existsSync(resolved)) return new Response('Not found', { status: 404 })
      return net.fetch(pathToFileURL(resolved).href)
    } catch (err) {
      return new Response(err instanceof Error ? err.message : 'Bad request', { status: 400 })
    }
  })

  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('app:getVersion', () => app.getVersion())

ipcMain.handle('clips:pickLocalFiles', async () => {
  const parent = BrowserWindow.getFocusedWindow() || mainWindow
  const result = await dialog.showOpenDialog(parent ?? undefined, {
    title: 'Add audio files',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'webm'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  })

  if (result.canceled || !result.filePaths.length) return []

  ensureDir(clipsDir())

  return result.filePaths.map((filePath) => {
    const base = path.basename(filePath)
    const dest = path.join(clipsDir(), `${Date.now()}-${base}`)
    fs.copyFileSync(filePath, dest)
    return {
      name: path.parse(base).name,
      filePath: dest,
      fileUrl: mediaUrl(dest),
      source: 'local',
    }
  })
})

ipcMain.handle('clips:downloadFromUrl', async (_event, url) => {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new Error('URL must start with http:// or https://')
  }

  ensureDir(clipsDir())

  const urlPath = new URL(url).pathname
  const rawName = path.basename(urlPath) || 'clip.mp3'
  const safeName = rawName.replace(/[<>:"/\\|?*]/g, '_')
  const dest = path.join(clipsDir(), `${Date.now()}-${safeName}`)

  await downloadFile(url, dest)

  return {
    name: path.parse(safeName).name,
    filePath: dest,
    fileUrl: mediaUrl(dest),
    source: 'url',
    sourceUrl: url,
  }
})

ipcMain.handle('clips:deleteFile', async (_event, filePath) => {
  if (typeof filePath !== 'string') return false
  const resolved = assertInsideClips(filePath)
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved)
    return true
  }
  return false
})

ipcMain.handle('board:load', async () => {
  const boardPath = getUserDataPath('board.json')
  if (!fs.existsSync(boardPath)) return null
  try {
    const board = JSON.parse(fs.readFileSync(boardPath, 'utf8'))
    return rewriteClipUrls(board)
  } catch {
    return null
  }
})

ipcMain.handle('board:save', async (_event, board) => {
  const boardPath = getUserDataPath('board.json')
  fs.writeFileSync(boardPath, JSON.stringify(board, null, 2), 'utf8')
  return true
})

ipcMain.handle('shell:openExternal', async (_event, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) {
    await shell.openExternal(url)
  }
})

ipcMain.handle('widget:setVisible', async (_event, visible) => {
  setWidgetVisible(Boolean(visible))
  return Boolean(visible)
})

ipcMain.handle('widget:update', async (_event, info) => {
  widgetInfo = {
    visible: Boolean(info?.visible),
    sceneName: typeof info?.sceneName === 'string' ? info.sceneName : widgetInfo.sceneName,
    sceneIndex: typeof info?.sceneIndex === 'number' ? info.sceneIndex : widgetInfo.sceneIndex,
    sceneCount: typeof info?.sceneCount === 'number' ? info.sceneCount : widgetInfo.sceneCount,
  }
  if (widgetInfo.visible) {
    createWidgetWindow()
  }
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.webContents.send('widget:info', widgetInfo)
  }
})

ipcMain.handle('widget:getInfo', async () => widgetInfo)
