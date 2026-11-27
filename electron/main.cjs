const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron')
const path = require('path')
const fs = require('fs')
const https = require('https')
const http = require('http')
const { pathToFileURL } = require('url')

const isDev = !app.isPackaged

/** @type {BrowserWindow | null} */
let mainWindow = null

function getUserDataPath(...segments) {
  return path.join(app.getPath('userData'), ...segments)
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1100,
    height: 720,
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

  if (isDev) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL || 'http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  mainWindow.on('closed', () => {
    mainWindow = null
  })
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
  ensureDir(getUserDataPath('clips'))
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
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Add audio files',
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Audio', extensions: ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'webm'] },
      { name: 'All Files', extensions: ['*'] },
    ],
  })

  if (result.canceled || !result.filePaths.length) return []

  const clipsDir = getUserDataPath('clips')
  ensureDir(clipsDir)

  return result.filePaths.map((filePath) => {
    const base = path.basename(filePath)
    const dest = path.join(clipsDir, `${Date.now()}-${base}`)
    fs.copyFileSync(filePath, dest)
    return {
      name: path.parse(base).name,
      filePath: dest,
      fileUrl: pathToFileURL(dest).href,
      source: 'local',
    }
  })
})

ipcMain.handle('clips:downloadFromUrl', async (_event, url) => {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new Error('URL must start with http:// or https://')
  }

  const clipsDir = getUserDataPath('clips')
  ensureDir(clipsDir)

  const urlPath = new URL(url).pathname
  const rawName = path.basename(urlPath) || 'clip.mp3'
  const safeName = rawName.replace(/[<>:"/\\|?*]/g, '_')
  const dest = path.join(clipsDir, `${Date.now()}-${safeName}`)

  await downloadFile(url, dest)

  return {
    name: path.parse(safeName).name,
    filePath: dest,
    fileUrl: pathToFileURL(dest).href,
    source: 'url',
    sourceUrl: url,
  }
})

ipcMain.handle('clips:deleteFile', async (_event, filePath) => {
  if (typeof filePath !== 'string') return false
  const clipsDir = getUserDataPath('clips')
  const resolved = path.resolve(filePath)
  if (!resolved.startsWith(path.resolve(clipsDir))) {
    throw new Error('Refusing to delete file outside clips directory')
  }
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
    return JSON.parse(fs.readFileSync(boardPath, 'utf8'))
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
