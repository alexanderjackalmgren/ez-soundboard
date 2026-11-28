const {
  app,
  BrowserWindow,
  ipcMain,
  dialog,
  shell,
  protocol,
  net,
  globalShortcut,
  screen,
  session,
} = require('electron')
const path = require('path')
const fs = require('fs')
const https = require('https')
const http = require('http')
const { pathToFileURL } = require('url')
const { randomUUID } = require('crypto')
const ytdlp = require('./ytdlp.cjs')
const { createDiscordBridge, setRelayUrl } = require('./discord.cjs')
const { createDiscordRelayHost, RELAY_URL } = require('./discordRelayHost.cjs')

const isDev = !app.isPackaged

/** @type {ReturnType<typeof createDiscordBridge> | null} */
let discordBridge = null
/** @type {ReturnType<typeof createDiscordRelayHost> | null} */
let discordRelayHost = null

/** @type {BrowserWindow | null} */
let mainWindow = null
/** @type {BrowserWindow | null} */
let widgetWindow = null
/** @type {{ padCombos: string[], sceneCycleCombo: string | null } | null} */
let hotkeyState = null

const WIDGET_ZOOM_STEPS = [1, 1.25, 1.5]

function normalizeWidgetZoom(value) {
  if (typeof value === 'number' && WIDGET_ZOOM_STEPS.includes(value)) return value
  return 1
}

/** @type {{ visible: boolean, extended: boolean, sceneName: string, sceneIndex: number, sceneCount: number, sceneNames: string[], sceneColors: Array<string|null>, sceneCycleCombo: string | null, cols: number, rows: number, pads: Array<{ id: string, name: string, empty: boolean, color: string|null }>, zoom: number }} */
let widgetInfo = {
  visible: true,
  extended: true,
  sceneName: 'Scene 1',
  sceneIndex: 0,
  sceneCount: 1,
  sceneNames: ['Scene 1'],
  sceneColors: [null],
  sceneCycleCombo: null,
  cols: 3,
  rows: 3,
  pads: [],
  zoom: 1,
}

/** Whether the pad drawer is open (bottom-anchored expand). Default open. */
let widgetExpanded = true

/** Compact widget top-left; restored across close / profile load. */
/** @type {{ x: number, y: number } | null} */
let widgetPosition = null

/** @type {ReturnType<typeof setTimeout> | null} */
let widgetPositionTimer = null

const DEFAULT_WINDOW_WIDTH = 1100
const DEFAULT_WINDOW_HEIGHT = 780
const MIN_WINDOW_WIDTH = 800
const MIN_WINDOW_HEIGHT = 560

/** @type {{ width: number, height: number } | null} */
let windowSize = null

/** Set true only after the quit-profile prompt finishes (or is skipped). */
let allowMainClose = false
/** Prevent re-entrant quit prompts while an async dialog is open. */
let quitPromptInFlight = false

/** @type {ReturnType<typeof setTimeout> | null} */
let windowSizeTimer = null

/** @type {string | null} */
let customMediaPath = null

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

/**
 * electron-builder portable apps unpack to %TEMP%; the real .exe location is here.
 * @returns {string | null}
 */
function portableRootDir() {
  const dir = process.env.PORTABLE_EXECUTABLE_DIR
  if (typeof dir === 'string' && dir.trim()) return path.resolve(dir.trim())
  return null
}

const portableRoot = portableRootDir()
if (portableRoot) {
  // Keep config / yt-dlp / board state next to the portable exe (not under temp).
  const portableData = path.join(portableRoot, 'data')
  fs.mkdirSync(portableData, { recursive: true })
  app.setPath('userData', portableData)
}

function getUserDataPath(...segments) {
  return path.join(app.getPath('userData'), ...segments)
}

function mediaConfigPath() {
  return getUserDataPath('media-config.json')
}

function defaultMediaDir() {
  if (portableRoot) {
    return path.join(portableRoot, 'media')
  }
  if (app.isPackaged) {
    return path.join(path.dirname(app.getPath('exe')), 'media')
  }
  return path.join(process.cwd(), 'media')
}

function loadCustomMediaPath() {
  try {
    const raw = JSON.parse(fs.readFileSync(mediaConfigPath(), 'utf8'))
    if (raw && typeof raw.mediaPath === 'string' && raw.mediaPath.trim()) {
      return path.resolve(raw.mediaPath)
    }
  } catch {
    // ignore
  }
  return null
}

function mediaDir() {
  return customMediaPath || defaultMediaDir()
}

function setCustomMediaPath(dir) {
  const resolved = path.resolve(dir)
  ensureDir(resolved)
  customMediaPath = resolved
  fs.writeFileSync(
    mediaConfigPath(),
    JSON.stringify({ mediaPath: resolved }, null, 2),
    'utf8',
  )
  ensureDir(profilesDir())
  return resolved
}

function clearCustomMediaPath() {
  customMediaPath = null
  try {
    if (fs.existsSync(mediaConfigPath())) fs.unlinkSync(mediaConfigPath())
  } catch {
    // ignore
  }
  ensureDir(mediaDir())
  ensureDir(profilesDir())
  return mediaDir()
}

function profilesDir() {
  return path.join(mediaDir(), 'profiles')
}

function legacyClipsDir() {
  return getUserDataPath('clips')
}

function ensureDir(dir) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
}

function isAllowedMediaPath(filePath) {
  const resolved = path.resolve(filePath)
  for (const root of [mediaDir(), legacyClipsDir()]) {
    ensureDir(root)
    const rel = path.relative(path.resolve(root), resolved)
    if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return true
    if (resolved === path.resolve(root)) return true
  }
  return false
}

function assertAllowedMediaPath(filePath) {
  const resolved = path.resolve(filePath)
  if (!isAllowedMediaPath(resolved)) {
    throw new Error('Refusing path outside media directories')
  }
  return resolved
}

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
  if (Array.isArray(board.pads)) {
    for (const pad of board.pads) {
      if (pad?.clip?.filePath) pad.clip.fileUrl = mediaUrl(pad.clip.filePath)
    }
  }
  return board
}

const ELECTRON_NUMPAD = {
  Numpad0: 'num0',
  Numpad1: 'num1',
  Numpad2: 'num2',
  Numpad3: 'num3',
  Numpad4: 'num4',
  Numpad5: 'num5',
  Numpad6: 'num6',
  Numpad7: 'num7',
  Numpad8: 'num8',
  Numpad9: 'num9',
  NumpadAdd: 'numadd',
  NumpadSubtract: 'numsub',
  NumpadMultiply: 'nummult',
  NumpadDivide: 'numdiv',
  NumpadDecimal: 'numdec',
  NumpadEnter: 'Enter',
}

function comboToAccelerator(combo) {
  const parts = String(combo).split('+').filter(Boolean)
  if (!parts.length) return null
  const rawKey = parts[parts.length - 1]
  const mods = parts.slice(0, -1).map((m) => (m === 'Ctrl' ? 'CommandOrControl' : m))
  let key = ELECTRON_NUMPAD[rawKey]
  if (!key) {
    if (rawKey.startsWith('Key') && rawKey.length === 4) key = rawKey.slice(3)
    else if (rawKey.startsWith('Digit') && rawKey.length === 6) key = rawKey.slice(5)
    else if (rawKey.startsWith('Arrow')) key = rawKey.replace('Arrow', '')
    else if (rawKey === 'Space') key = 'Space'
    else key = rawKey
  }
  return [...mods, key].join('+')
}

function clearGlobalHotkeys() {
  try {
    globalShortcut.unregisterAll()
  } catch {
    // ignore
  }
}

/**
 * Global shortcuts consume key events on Windows even if the callback no-ops.
 * Only register them while the main window is unfocused so in-app keys still work.
 */
function applyGlobalHotkeys() {
  clearGlobalHotkeys()
  if (!hotkeyState || !mainWindow || mainWindow.isDestroyed()) return
  if (mainWindow.isFocused()) return

  const seen = new Set()

  for (const combo of hotkeyState.padCombos || []) {
    const accel = comboToAccelerator(combo)
    if (!accel || seen.has(accel)) continue
    seen.add(accel)
    try {
      globalShortcut.register(accel, () => {
        if (mainWindow && !mainWindow.isDestroyed()) {
          mainWindow.webContents.send('hotkeys:fire', { type: 'pad', combo })
        }
      })
    } catch (err) {
      console.warn('Failed to register pad hotkey', accel, err)
    }
  }

  if (hotkeyState.sceneCycleCombo) {
    const accel = comboToAccelerator(hotkeyState.sceneCycleCombo)
    if (accel && !seen.has(accel)) {
      const combo = hotkeyState.sceneCycleCombo
      try {
        globalShortcut.register(accel, () => {
          if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('hotkeys:fire', { type: 'scene', combo })
          }
        })
      } catch (err) {
        console.warn('Failed to register scene hotkey', accel, err)
      }
    }
  }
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

function normalizeWindowSize(value) {
  if (!value || typeof value !== 'object') return null
  if (typeof value.width !== 'number' || typeof value.height !== 'number') return null
  if (Number.isNaN(value.width) || Number.isNaN(value.height)) return null
  return {
    width: Math.max(MIN_WINDOW_WIDTH, Math.round(value.width)),
    height: Math.max(MIN_WINDOW_HEIGHT, Math.round(value.height)),
  }
}

function readSavedWindowSize() {
  try {
    const boardPath = getUserDataPath('board.json')
    if (!fs.existsSync(boardPath)) return null
    const raw = JSON.parse(fs.readFileSync(boardPath, 'utf8'))
    return normalizeWindowSize(raw?.windowSize)
  } catch {
    return null
  }
}

function persistWindowSizeToBoard(size) {
  const next = normalizeWindowSize(size)
  if (!next) return
  windowSize = next
  try {
    const boardPath = getUserDataPath('board.json')
    let board = {}
    if (fs.existsSync(boardPath)) {
      board = JSON.parse(fs.readFileSync(boardPath, 'utf8'))
    }
    board.windowSize = next
    fs.writeFileSync(boardPath, JSON.stringify(board, null, 2), 'utf8')
  } catch (err) {
    console.warn('Failed to persist window size', err)
  }
}

function currentMainWindowSize() {
  if (!mainWindow || mainWindow.isDestroyed()) return null
  const bounds = typeof mainWindow.getNormalBounds === 'function'
    ? mainWindow.getNormalBounds()
    : mainWindow.getBounds()
  return normalizeWindowSize({ width: bounds.width, height: bounds.height })
}

function emitWindowSize(immediate = false) {
  const size = currentMainWindowSize()
  if (!size) return
  windowSize = size
  const send = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('window:size', size)
    }
  }
  if (immediate) {
    if (windowSizeTimer) {
      clearTimeout(windowSizeTimer)
      windowSizeTimer = null
    }
    send()
    return
  }
  if (windowSizeTimer) clearTimeout(windowSizeTimer)
  windowSizeTimer = setTimeout(() => {
    windowSizeTimer = null
    send()
  }, 150)
}

function applyWindowSize(size, { animate = false } = {}) {
  const next = normalizeWindowSize(size)
  if (!next || !mainWindow || mainWindow.isDestroyed()) return
  windowSize = next
  if (mainWindow.isMaximized()) return
  const bounds = mainWindow.getBounds()
  if (bounds.width === next.width && bounds.height === next.height) return
  mainWindow.setSize(next.width, next.height, animate)
}

function persistMainWindowSizeNow() {
  const size = currentMainWindowSize()
  if (!size) return
  emitWindowSize(true)
  persistWindowSizeToBoard(size)
}

/**
 * Ask the renderer for a one-shot reply on `replyChannel`.
 * @template T
 * @param {string} requestChannel
 * @param {string} replyChannel
 * @param {unknown} [payload]
 * @param {number} [timeoutMs]
 * @returns {Promise<T | null>}
 */
function askRenderer(requestChannel, replyChannel, payload, timeoutMs = 20000) {
  return new Promise((resolve) => {
    if (!mainWindow || mainWindow.isDestroyed()) {
      resolve(null)
      return
    }
    const target = mainWindow.webContents
    const timer = setTimeout(() => {
      ipcMain.removeListener(replyChannel, onReply)
      resolve(null)
    }, timeoutMs)
    /** @param {Electron.IpcMainEvent} event */
    function onReply(event, result) {
      if (event.sender !== target) return
      clearTimeout(timer)
      ipcMain.removeListener(replyChannel, onReply)
      resolve(result ?? null)
    }
    ipcMain.on(replyChannel, onReply)
    target.send(requestChannel, payload)
  })
}

async function finishMainClose() {
  allowMainClose = true
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.destroy()
  }
}

async function handleMainWindowClosePrompt() {
  if (quitPromptInFlight) return
  quitPromptInFlight = true
  try {
    persistMainWindowSizeNow()

    /** @type {{ shouldPrompt?: boolean, hasActiveProfile?: boolean, profileName?: string | null, labels?: Record<string, string> } | null} */
    const state = await askRenderer('app:quit-prompt', 'app:quit-prompt-result')
    if (!state?.shouldPrompt) {
      await finishMainClose()
      return
    }

    const labels = state.labels || {}
    const hasActive = Boolean(state.hasActiveProfile)
    const buttons = hasActive
      ? [labels.update || 'Update', labels.dontSave || "Don't save", labels.cancel || 'Cancel']
      : [labels.saveAs || 'Save as…', labels.dontSave || "Don't save", labels.cancel || 'Cancel']

    const parent = mainWindow && !mainWindow.isDestroyed() ? mainWindow : undefined
    const { response } = await dialog.showMessageBox(parent, {
      type: 'question',
      buttons,
      defaultId: 0,
      cancelId: 2,
      noLink: true,
      title: labels.title || 'Save profile?',
      message: labels.message || 'Save your profile before quitting?',
      detail: labels.detail || '',
    })

    if (response === 2) {
      // Cancel — abort quit
      return
    }

    if (response === 0) {
      let name =
        typeof state.profileName === 'string' && state.profileName.trim()
          ? state.profileName.trim()
          : ''
      let asNew = !hasActive

      if (!hasActive) {
        const nameResult = await askRenderer(
          'app:quit-ask-name',
          'app:quit-name-result',
          {
            prompt: labels.saveAsPrompt || 'Profile name:',
            defaultName: labels.defaultName || 'Profile',
          },
        )
        const entered =
          nameResult && typeof nameResult.name === 'string' ? nameResult.name.trim() : ''
        if (!entered) {
          // Empty / cancelled name entry aborts quit
          return
        }
        name = entered
        asNew = true
      } else if (!name) {
        name = labels.defaultName || 'Profile'
      }

      const saveResult = await askRenderer('app:quit-save-profile', 'app:quit-save-result', {
        name,
        asNew,
      })
      if (!saveResult?.ok) {
        // Stay open so the user can fix / retry
        if (parent && saveResult?.error) {
          await dialog.showMessageBox(parent, {
            type: 'error',
            buttons: [labels.cancel || 'OK'],
            defaultId: 0,
            noLink: true,
            title: labels.title || 'Save profile?',
            message: String(saveResult.error),
          })
        }
        return
      }
    }

    await finishMainClose()
  } finally {
    quitPromptInFlight = false
  }
}

function createWindow() {
  if (!windowSize) windowSize = readSavedWindowSize()
  const size = windowSize || {
    width: DEFAULT_WINDOW_WIDTH,
    height: DEFAULT_WINDOW_HEIGHT,
  }

  mainWindow = new BrowserWindow({
    width: size.width,
    height: size.height,
    minWidth: MIN_WINDOW_WIDTH,
    minHeight: MIN_WINDOW_HEIGHT,
    title: 'EZ Soundboard',
    icon: path.join(__dirname, 'icon.ico'),
    backgroundColor: '#1a1a1a',
    // Keep Discord PCM pump alive while alt-tabbed / unfocused.
    backgroundThrottling: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
      backgroundThrottling: false,
    },
  })
  mainWindow.webContents.setBackgroundThrottling(false)

  loadAppUrl(mainWindow, '')
  if (isDev) {
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  }

  mainWindow.on('blur', () => {
    applyGlobalHotkeys()
  })
  mainWindow.on('focus', () => {
    clearGlobalHotkeys()
  })

  mainWindow.on('resize', () => {
    if (mainWindow && !mainWindow.isDestroyed() && mainWindow.isMaximized()) return
    emitWindowSize(false)
  })

  mainWindow.on('close', (event) => {
    if (allowMainClose) {
      persistMainWindowSizeNow()
      return
    }
    event.preventDefault()
    void handleMainWindowClosePrompt()
  })

  mainWindow.on('closed', () => {
    mainWindow = null
    allowMainClose = false
    clearGlobalHotkeys()
    closeWidgetWindow()
  })
}

const WIDGET_COMPACT_HEIGHT = 56
const WIDGET_COMPACT_WIDTH = 260
const WIDGET_BIND_EXTRA = 72
const WIDGET_CELL = 38
const WIDGET_GAP = 4
const WIDGET_PAD_Y = 8

function widgetCellMetrics(info) {
  const zoom = normalizeWidgetZoom(info?.zoom)
  return {
    zoom,
    cell: Math.round(WIDGET_CELL * zoom),
    gap: Math.max(WIDGET_GAP, Math.round(WIDGET_GAP * zoom)),
    padY: Math.max(WIDGET_PAD_Y, Math.round(WIDGET_PAD_Y * zoom)),
  }
}

function widgetBaseWidth(info) {
  const { zoom, cell, gap } = widgetCellMetrics(info)
  const padX = Math.max(16, Math.round(16 * zoom))
  const cols = Math.max(1, Number(info?.cols) || 3)
  const bindExtra = info?.sceneCycleCombo ? Math.round(WIDGET_BIND_EXTRA * zoom) : 0
  // Grow the whole chrome with zoom so the window widens even when the pad
  // grid is narrower than the compact baseline.
  const compactBase = Math.round(WIDGET_COMPACT_WIDTH * zoom) + bindExtra
  if (info?.extended) {
    return Math.max(compactBase, cols * cell + (cols - 1) * gap + padX * 2)
  }
  return compactBase
}

function widgetSize(info, expanded = widgetExpanded) {
  const width = widgetBaseWidth(info)
  if (!info?.extended || !expanded) {
    return { width, height: WIDGET_COMPACT_HEIGHT }
  }
  const rows = Math.max(1, Number(info.rows) || 1)
  const { cell, gap, padY } = widgetCellMetrics(info)
  return {
    width,
    height: WIDGET_COMPACT_HEIGHT + rows * cell + (rows - 1) * gap + padY,
  }
}

function clampWidgetPoint(x, y, width, height) {
  const display = screen.getDisplayNearestPoint({ x, y })
  const wa = display.workArea
  return {
    x: Math.min(Math.max(Math.round(x), wa.x), Math.max(wa.x, wa.x + wa.width - width)),
    y: Math.min(Math.max(Math.round(y), wa.y), Math.max(wa.y, wa.y + wa.height - height)),
  }
}

function compactPositionFromBounds(bounds) {
  const compact = widgetSize(widgetInfo, false)
  return {
    x: Math.round(bounds.x),
    y: Math.round(bounds.y + bounds.height - compact.height),
  }
}

function emitWidgetPosition(immediate = false) {
  if (!widgetWindow || widgetWindow.isDestroyed()) return
  const pos = compactPositionFromBounds(widgetWindow.getBounds())
  widgetPosition = pos
  const send = () => {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.webContents.send('widget:position', pos)
    }
  }
  if (immediate) {
    if (widgetPositionTimer) {
      clearTimeout(widgetPositionTimer)
      widgetPositionTimer = null
    }
    send()
    return
  }
  if (widgetPositionTimer) clearTimeout(widgetPositionTimer)
  widgetPositionTimer = setTimeout(() => {
    widgetPositionTimer = null
    send()
  }, 120)
}

function placeWidgetFromSaved() {
  if (!widgetWindow || widgetWindow.isDestroyed() || !widgetPosition) return
  const { width, height } = widgetSize(widgetInfo, widgetExpanded)
  const compact = widgetSize(widgetInfo, false)
  const clamped = clampWidgetPoint(widgetPosition.x, widgetPosition.y, compact.width, compact.height)
  widgetPosition = clamped
  const y = clamped.y + compact.height - height
  widgetWindow.setBounds({ x: clamped.x, y, width, height }, false)
}

function applyWidgetBounds() {
  if (!widgetWindow || widgetWindow.isDestroyed()) return
  if (!widgetInfo.extended) widgetExpanded = false
  const prev = widgetWindow.getBounds()
  const { width, height } = widgetSize(widgetInfo, widgetExpanded)
  // Keep the bottom edge fixed so the drawer grows/shrinks upward.
  const y = prev.y + prev.height - height
  widgetWindow.setBounds({ x: prev.x, y, width, height }, false)
  widgetWindow.setFocusable(Boolean(widgetInfo.extended))
}

function closeWidgetWindow() {
  if (!widgetWindow || widgetWindow.isDestroyed()) {
    widgetWindow = null
    return
  }
  emitWidgetPosition(true)
  widgetExpanded = false
  widgetWindow.close()
  widgetWindow = null
}

function createWidgetWindow() {
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    applyWidgetBounds()
    if (!widgetWindow.isVisible()) widgetWindow.showInactive()
    return widgetWindow
  }

  const size = widgetSize(widgetInfo)
  /** @type {Electron.BrowserWindowConstructorOptions} */
  const options = {
    width: size.width,
    height: size.height,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    frame: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    focusable: Boolean(widgetInfo.extended),
    show: false,
    backgroundColor: '#1a1a1a',
    title: 'EZ Scene',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    },
  }

  if (widgetPosition) {
    const clamped = clampWidgetPoint(widgetPosition.x, widgetPosition.y, size.width, size.height)
    widgetPosition = clamped
    options.x = clamped.x
    options.y = clamped.y
  }

  widgetWindow = new BrowserWindow(options)

  loadAppUrl(widgetWindow, '#widget')
  widgetWindow.setAlwaysOnTop(true, 'screen-saver')
  widgetWindow.once('ready-to-show', () => {
    if (widgetWindow && !widgetWindow.isDestroyed()) {
      placeWidgetFromSaved()
      applyWidgetBounds()
      widgetWindow.showInactive()
      widgetWindow.webContents.send('widget:info', widgetInfo)
    }
  })

  widgetWindow.on('moved', () => {
    emitWidgetPosition(false)
  })

  widgetWindow.on('closed', () => {
    widgetWindow = null
  })

  return widgetWindow
}

function setWidgetVisible(visible) {
  widgetInfo = { ...widgetInfo, visible }
  if (visible) {
    widgetExpanded = true
    createWidgetWindow()
  } else {
    closeWidgetWindow()
  }
}

function downloadFile(url, destPath) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    const file = fs.createWriteStream(destPath)
    /** @type {Record<string, string>} */
    const headers = {
      'User-Agent':
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36 EZ-Soundboard/1.0',
      Accept: '*/*',
    }
    try {
      const host = new URL(url).hostname
      // Zedge serves files from dw.zobj.net but expects a zedge referer
      headers.Referer = /zobj\.net$/i.test(host) ? 'https://www.zedge.net/' : `${new URL(url).origin}/`
    } catch {
      // ignore
    }
    const request = client.get(
      url,
      { headers },
      (response) => {
        if (
          response.statusCode &&
          response.statusCode >= 300 &&
          response.statusCode < 400 &&
          response.headers.location
        ) {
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
      },
    )

    request.on('error', (err) => {
      file.close()
      if (fs.existsSync(destPath)) fs.unlinkSync(destPath)
      reject(err)
    })
  })
}

function guessAudioNameFromUrl(url) {
  try {
    const parsed = new URL(url)
    const fileParam = parsed.searchParams.get('filename') || parsed.searchParams.get('f')
    if (fileParam) return path.parse(fileParam).name
    const base = path.basename(parsed.pathname) || 'clip.mp3'
    const withoutExt = base.replace(/\.(mp3|m4a|ogg|wav|aac|flac)$/i, '')
    return decodeURIComponent(withoutExt).replace(/[<>:"/\\|?*]/g, '_').trim() || 'clip'
  } catch {
    return 'clip'
  }
}

function isLikelyAudioUrl(url) {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) return false
  if (/\.(mp3|m4a|ogg|wav|aac|flac)(\?|#|&|$)/i.test(url)) return true
  if (/\/(?:audio|sound|sounds|board_sounds|board_sounds_rendered|transcoding|download|previews|active_storage\/sfx)\//i.test(url)) {
    return true
  }
  if (/dw\.zobj\.net\/download\//i.test(url)) return true
  if (/sound-effects-media\.bbcrewind\.co\.uk\//i.test(url)) return true
  if (/tank\.101soundboards\.com\//i.test(url)) return true
  if (/[?&]f=[^&]+\.(?:mp3|m4a|ogg|wav|aac|flac)(?:&|$)/i.test(url)) return true
  return false
}

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    const client = url.startsWith('https') ? https : http
    const request = client.get(
      url,
      {
        headers: {
          Accept: 'application/json',
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36 EZ-Soundboard/1.0',
        },
      },
      (response) => {
        if (
          response.statusCode &&
          response.statusCode >= 300 &&
          response.statusCode < 400 &&
          response.headers.location
        ) {
          fetchJson(response.headers.location).then(resolve).catch(reject)
          return
        }
        if (response.statusCode !== 200) {
          reject(new Error(`JSON fetch failed with status ${response.statusCode}`))
          return
        }
        const chunks = []
        response.on('data', (chunk) => chunks.push(chunk))
        response.on('end', () => {
          try {
            resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')))
          } catch (err) {
            reject(err)
          }
        })
      },
    )
    request.on('error', reject)
  })
}

/**
 * Host-specific APIs that don't put direct MP3 links in HTML.
 * @param {string} pageUrl
 * @param {Map<string, { url: string, title: string, duration: number | null }>} found
 */
async function enrichKnownHosts(pageUrl, found) {
  let parsed
  try {
    parsed = new URL(pageUrl)
  } catch {
    return
  }

  try {
    if (parsed.hostname.includes('bbcrewind.co.uk')) {
      const q = parsed.searchParams.get('q') || ''
      const api = `https://sound-effects-api.bbcrewind.co.uk/api/sfx/cached/search?q=${encodeURIComponent(q)}&pageSize=48`
      const data = await fetchJson(api)
      const results = (data && data.results) || []
      for (const item of results) {
        if (!item || !item.id) continue
        const url = `https://sound-effects-media.bbcrewind.co.uk/mp3/${item.id}.mp3`
        const title = String(
          (item.additionalMetadata && item.additionalMetadata.bandDescription) ||
            item.description ||
            item.id,
        )
          .replace(/[<>:"/\\|?*]/g, '_')
          .trim()
          .slice(0, 120) || item.id
        const duration =
          typeof item.duration === 'number' ? Math.max(0, item.duration / 1000) : null
        found.set(url, { url, title, duration })
      }
    }
  } catch {
    // ignore host enrich failures
  }
}

function grabberExtractInPage() {
  const found = new Map()

  function normalizeCaptured(raw) {
    return String(raw || '')
      .replace(/\\u0026/gi, '&')
      .replace(/\\\//g, '/')
      .replace(/&amp;/g, '&')
  }

  function nameFromUrl(clean) {
    try {
      const u = new URL(clean)
      const raw =
        u.searchParams.get('filename') ||
        u.searchParams.get('f') ||
        decodeURIComponent(u.pathname.split('/').pop() || 'clip')
      return raw.replace(/\.(mp3|m4a|ogg|wav|aac|flac)$/i, '')
    } catch {
      return 'clip'
    }
  }

  function looksLikeAudio(clean) {
    return (
      /\.(mp3|m4a|ogg|wav|aac|flac)(\?|#|&|$)/i.test(clean) ||
      /\/(?:audio|sound|sounds|board_sounds|board_sounds_rendered|transcoding|download|previews|active_storage\/sfx)\//i.test(
        clean,
      ) ||
      /dw\.zobj\.net\/download\//i.test(clean) ||
      /sound-effects-media\.bbcrewind\.co\.uk\//i.test(clean) ||
      /tank\.101soundboards\.com\//i.test(clean) ||
      /[?&]f=[^&]+\.(?:mp3|m4a|ogg|wav|aac|flac)(?:&|$)/i.test(clean)
    )
  }

  function add(url, title, duration) {
    if (!url || typeof url !== 'string') return
    let absolute = normalizeCaptured(url)
    if (absolute.startsWith('//')) absolute = `${location.protocol}${absolute}`
    try {
      absolute = new URL(absolute, location.href).href
    } catch {
      return
    }
    if (!/^https?:/i.test(absolute)) return
    const clean = absolute.split('#')[0]
    if (!looksLikeAudio(clean)) return

    const fallback = nameFromUrl(clean)
    let name = title && String(title).trim()
    if (name) {
      name = name
        .replace(/^Play\s+/i, '')
        .replace(/^Ringtone:\s*/i, '')
        .replace(/\s+sound$/i, '')
        .replace(/\d+\s*s$/i, '')
        .trim()
    }
    if (!name) name = fallback
    name = name.replace(/[<>:"/\\|?*]/g, '_').trim() || 'clip'

    const existing = found.get(clean)
    if (existing) {
      if (name !== fallback && existing.title === fallback) existing.title = name
      if (typeof duration === 'number' && existing.duration == null) {
        existing.duration = duration
      }
      return
    }

    found.set(clean, {
      url: clean,
      title: name,
      duration: typeof duration === 'number' ? duration : null,
    })
  }

  // Myinstants-style buttons: play('/media/sounds/foo.mp3', ...)
  document.querySelectorAll('button[onclick], a[onclick]').forEach((el) => {
    const onclick = el.getAttribute('onclick') || ''
    const playMatch = onclick.match(
      /play\s*\(\s*['"]([^'"]+\.(?:mp3|m4a|ogg|wav|aac|flac)[^'"]*)['"]/i,
    )
    if (!playMatch) return
    const label =
      el.getAttribute('title') ||
      el.getAttribute('aria-label') ||
      el.textContent
    add(playMatch[1], label)
  })

  // Common data-* / source hooks (101soundboards, Mixkit, etc.)
  const dataAttrs = [
    'data-sound-filename-url',
    'data-audio',
    'data-audio-url',
    'data-mp3',
    'data-src',
    'data-url',
    'data-file',
  ]
  document.querySelectorAll(dataAttrs.map((a) => `[${a}]`).join(',')).forEach((el) => {
    for (const attr of dataAttrs) {
      const val = el.getAttribute(attr)
      if (!val) continue
      const label =
        el.getAttribute('title') ||
        el.getAttribute('aria-label') ||
        el.getAttribute('data-sound-name') ||
        el.getAttribute('data-title') ||
        el.textContent
      add(val, label)
    }
  })

  document.querySelectorAll('audio, video').forEach((el) => {
    add(el.currentSrc || el.src, el.getAttribute('title') || el.getAttribute('aria-label'))
    el.querySelectorAll('source').forEach((source) => {
      add(
        source.getAttribute('data-sound-filename-url') || source.src,
        source.getAttribute('title') || el.getAttribute('title'),
      )
    })
  })

  const html = normalizeCaptured(document.documentElement.innerHTML)

  // schema.org contentUrl
  for (const match of html.matchAll(/"contentUrl"\s*:\s*"([^"]+)"/gi)) {
    add(match[1])
  }

  // Zedge signed downloads
  const zedgeRe = /https:\/\/dw\.zobj\.net\/download\/v1\/[^"'\\\s<>]+/gi
  for (const match of html.matchAll(zedgeRe)) {
    add(match[0])
  }

  // 101soundboards signed tank CDN
  const tankRe = /https:\/\/tank\.101soundboards\.com\/[^"'\\\s<>]+/gi
  for (const match of html.matchAll(tankRe)) {
    add(match[0])
  }

  // Absolute + protocol-relative audio URLs (Sonilo/Mixkit/Freesound often use //cdn...)
  const absoluteRe =
    /(?:https?:)?\/\/[^"'\\\s<>]+?\.(?:mp3|m4a|ogg|wav|aac|flac)(?:[?#&][^"'\\\s<>]*)?/gi
  for (const match of html.matchAll(absoluteRe)) {
    add(match[0])
  }

  // Relative / root-relative audio paths:
  // Myinstants /media/sounds, NotificationSounds /storage/sounds,
  // SoundBible /clip.mp3 or mp3/clip.mp3, PacDV preview/*.mp3 & *_sounds/*.wav
  const relativeRe =
    /(?:^|["'(=\s])((?:\/|\.\/)?(?:(?:media\/)?(?:sounds?|audio)|storage\/sounds|mp3|wav|ogg|preview|[a-z0-9_-]*sounds?)\/[^"'\\\s<>]+?\.(?:mp3|m4a|ogg|wav|aac|flac)(?:\?[^"'\\\s<>]*)?)/gi
  for (const match of html.matchAll(relativeRe)) {
    add(match[1])
  }

  // SoundBible-style root files: href="/clip-name.mp3"
  const rootFileRe =
    /(?:^|["'(=\s])(\/[A-Za-z0-9][^"'\\\s<>/]*?\.(?:mp3|m4a|ogg|wav|aac|flac)(?:\?[^"'\\\s<>]*)?)/gi
  for (const match of html.matchAll(rootFileRe)) {
    add(match[1])
  }

  try {
    performance.getEntriesByType('resource').forEach((entry) => add(entry.name))
  } catch {
    // ignore
  }

  // Prefer mp3 when the same Freesound/Mixkit stem also has ogg/wav
  const items = Array.from(found.values())
  const mp3Stems = new Set(
    items
      .filter((item) => /\.mp3(\?|#|&|$)/i.test(item.url))
      .map((item) => item.url.replace(/\.(mp3|m4a|ogg|wav|aac|flac)(?=[?#&]|$)/i, '')),
  )
  return items.filter((item) => {
    if (!/\.(ogg|wav)(\?|#|&|$)/i.test(item.url)) return true
    const stem = item.url.replace(/\.(mp3|m4a|ogg|wav|aac|flac)(?=[?#&]|$)/i, '')
    return !mp3Stems.has(stem)
  })
}

async function grabberEnrichInPage() {
  const extras = []
  try {
    if (location.hostname.includes('pixabay.com') && window.__BOOTSTRAP_URL__) {
      const res = await fetch(window.__BOOTSTRAP_URL__, {
        headers: { Accept: 'application/json', 'X-Fetch-Bootstrap': '1' },
      })
      if (res.ok) {
        const data = await res.json()
        const results = (data && data.page && data.page.results) || []
        for (const item of results) {
          const src = item && item.sources && item.sources.src
          if (!src) continue
          extras.push({
            url: src,
            title: (item.name || (item.sources && item.sources.filename) || 'clip')
              .toString()
              .replace(/\.(mp3|m4a|ogg|wav|aac|flac)$/i, ''),
            duration: typeof item.duration === 'number' ? item.duration : null,
          })
        }
      }
    }
  } catch {
    // ignore
  }
  return extras
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/**
 * Load a page in a throwaway window and collect discoverable audio URLs.
 * @param {string} pageUrl
 */
async function scanPageForAudio(pageUrl) {
  if (typeof pageUrl !== 'string' || !/^https?:\/\//i.test(pageUrl)) {
    throw new Error('Page URL must start with http:// or https://')
  }

  /** @type {Map<string, { url: string, title: string, duration: number | null }>} */
  const found = new Map()
  const partition = `grabber-${Date.now()}-${Math.random().toString(16).slice(2)}`
  const win = new BrowserWindow({
    show: false,
    width: 1280,
    height: 900,
    webPreferences: {
      partition,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  })

  const session = win.webContents.session
  const onCompleted = (details) => {
    if (!isLikelyAudioUrl(details.url)) return
    if (details.statusCode && details.statusCode >= 400) return
    const url = details.url.split('#')[0]
    if (found.has(url)) return
    found.set(url, {
      url,
      title: guessAudioNameFromUrl(url),
      duration: null,
    })
  }
  session.webRequest.onCompleted({ urls: ['*://*/*'] }, onCompleted)

  try {
    await win.loadURL(pageUrl, {
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36 EZ-Soundboard/1.0',
    })
    await sleep(2200)

    const fromDom = await win.webContents.executeJavaScript(
      `(${grabberExtractInPage.toString()})()`,
    )
    if (Array.isArray(fromDom)) {
      for (const item of fromDom) {
        if (!item || !item.url) continue
        found.set(item.url, {
          url: item.url,
          title: String(item.title || guessAudioNameFromUrl(item.url)),
          duration: typeof item.duration === 'number' ? item.duration : null,
        })
      }
    }

    const extras = await win.webContents.executeJavaScript(
      `(${grabberEnrichInPage.toString()})()`,
    )
    if (Array.isArray(extras)) {
      for (const item of extras) {
        if (!item || !item.url) continue
        found.set(item.url, {
          url: item.url,
          title: String(item.title || guessAudioNameFromUrl(item.url)),
          duration: typeof item.duration === 'number' ? item.duration : null,
        })
      }
    }

    await enrichKnownHosts(pageUrl, found)
  } finally {
    try {
      session.webRequest.onCompleted({ urls: ['*://*/*'] }, null)
    } catch {
      // ignore
    }
    if (!win.isDestroyed()) win.destroy()
  }

  return [...found.values()].sort((a, b) => a.title.localeCompare(b.title))
}

async function downloadGrabberItem(item) {
  if (!item || typeof item.url !== 'string' || !/^https?:\/\//i.test(item.url)) {
    throw new Error('Invalid audio URL')
  }
  ensureDir(mediaDir())
  const preferred = String(item.title || guessAudioNameFromUrl(item.url))
    .replace(/[<>:"/\\|?*]/g, '_')
    .trim() || 'clip'
  const extMatch = item.url.match(/\.(mp3|m4a|ogg|wav|aac|flac)(?=[?#&]|$)/i)
  const ext = extMatch ? `.${extMatch[1].toLowerCase()}` : '.mp3'
  const dest = path.join(mediaDir(), `${Date.now()}-${preferred}${ext}`)
  await downloadFile(item.url, dest)
  return {
    name: preferred,
    filePath: dest,
    fileUrl: mediaUrl(dest),
    source: 'url',
    sourceUrl: item.url,
  }
}

function importSourceFile(sourcePath, preferredName, move) {
  ensureDir(mediaDir())
  const ext = path.extname(sourcePath) || '.mp3'
  const safeBase = (preferredName || path.parse(sourcePath).name)
    .replace(/[<>:"/\\|?*]/g, '_')
    .trim() || 'clip'
  const dest = path.join(mediaDir(), `${Date.now()}-${safeBase}${ext}`)

  if (move) {
    try {
      fs.renameSync(sourcePath, dest)
    } catch {
      fs.copyFileSync(sourcePath, dest)
      try {
        fs.unlinkSync(sourcePath)
      } catch {
        // keep copy if delete fails
      }
    }
  } else {
    fs.copyFileSync(sourcePath, dest)
  }

  return {
    name: preferredName || path.parse(sourcePath).name,
    filePath: dest,
    fileUrl: mediaUrl(dest),
    source: 'local',
  }
}

app.whenReady().then(() => {
  customMediaPath = loadCustomMediaPath()
  ensureDir(mediaDir())
  ensureDir(legacyClipsDir())
  ensureDir(profilesDir())

  // Allow capturing a local audio input (virtual cable) for the Discord funnel
  session.defaultSession.setPermissionRequestHandler((_wc, permission, callback) => {
    if (permission === 'media' || permission === 'microphone') {
      callback(true)
      return
    }
    callback(false)
  })
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => {
    return permission === 'media' || permission === 'microphone'
  })

  setRelayUrl(RELAY_URL)
  discordRelayHost = createDiscordRelayHost({
    userDataPath: app.getPath('userData'),
    onStatus: (payload) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('discord:relayStatus', payload)
      }
    },
  })
  discordBridge = createDiscordBridge({
    userDataPath: app.getPath('userData'),
    onStatus: (payload) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('discord:status', payload)
      }
    },
  })
  void discordRelayHost.restore().then(() => {
    void discordBridge?.restore()
    void discordBridge?.getConfig()
  })

  protocol.handle('ezsound', (request) => {
    try {
      const parsed = new URL(request.url)
      const filePath = parsed.searchParams.get('path')
      if (!filePath) return new Response('Missing path', { status: 400 })
      const resolved = assertAllowedMediaPath(filePath)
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

app.on('will-quit', () => {
  clearGlobalHotkeys()
  void discordRelayHost?.dispose()
})

app.on('window-all-closed', () => {
  clearGlobalHotkeys()
  if (process.platform !== 'darwin') app.quit()
})

ipcMain.handle('app:getVersion', () => app.getVersion())

ipcMain.handle('discord:getStatus', () => discordBridge?.getStatus() || null)
ipcMain.handle('discord:getConfig', async () => discordBridge?.getConfig() || null)
ipcMain.handle('discord:login', async () => discordBridge?.login())
ipcMain.handle('discord:logout', async () => discordBridge?.logout())
ipcMain.handle('discord:join', async (_e, force) => discordBridge?.join(Boolean(force)))
ipcMain.handle('discord:leave', async () => discordBridge?.leave())
ipcMain.handle('discord:setMuted', async (_e, muted) => discordBridge?.setMuted(Boolean(muted)))
ipcMain.on('discord:pcm', (_e, payload) => {
  if (!discordBridge || !payload) return
  let buf
  if (Buffer.isBuffer(payload)) {
    buf = payload
  } else if (payload instanceof ArrayBuffer) {
    buf = Buffer.from(payload)
  } else if (ArrayBuffer.isView(payload)) {
    buf = Buffer.from(payload.buffer, payload.byteOffset, payload.byteLength)
  } else {
    buf = Buffer.from(new Uint8Array(payload))
  }
  if (!buf.length) return
  discordBridge.sendPcm(buf)
})

ipcMain.handle('media:readBytes', async (_e, fileUrl) => {
  try {
    if (typeof fileUrl !== 'string' || !fileUrl.startsWith('ezsound:')) return null
    const parsed = new URL(fileUrl)
    const filePath = parsed.searchParams.get('path')
    if (!filePath) return null
    const resolved = assertAllowedMediaPath(filePath)
    if (!fs.existsSync(resolved)) return null
    const buf = fs.readFileSync(resolved)
    return buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
  } catch {
    return null
  }
})

ipcMain.handle('discord:relayGetStatus', () => discordRelayHost?.getStatus() || null)
ipcMain.handle('discord:relaySaveAndStart', async (_e, creds) => {
  const status = await discordRelayHost?.saveAndStart(creds || {})
  if (status?.state === 'running') {
    void discordBridge?.getConfig()
  }
  return status || null
})
ipcMain.handle('discord:relayStart', async () => {
  const status = await discordRelayHost?.start()
  if (status?.state === 'running') {
    void discordBridge?.getConfig()
  }
  return status || null
})
ipcMain.handle('discord:relayStop', async () => discordRelayHost?.stop() || null)
ipcMain.handle('discord:relayClear', async () => discordRelayHost?.clearAndStop() || null)

ipcMain.handle('clips:pickSources', async () => {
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
  return result.filePaths.map((filePath) => ({
    path: filePath,
    defaultName: path.parse(filePath).name,
  }))
})

ipcMain.handle('clips:import', async (_event, request) => {
  if (!request || typeof request.sourcePath !== 'string') {
    throw new Error('Invalid import request')
  }
  return importSourceFile(request.sourcePath, request.name, Boolean(request.move))
})

/** Legacy helper — copy into media without prompts */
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
  return result.filePaths.map((filePath) =>
    importSourceFile(filePath, path.parse(filePath).name, false),
  )
})

ipcMain.handle('clips:downloadFromUrl', async (_event, url) => {
  if (typeof url !== 'string' || !/^https?:\/\//i.test(url)) {
    throw new Error('URL must start with http:// or https://')
  }
  return downloadGrabberItem({ url, title: guessAudioNameFromUrl(url) })
})

ipcMain.handle('grabber:scan', async (_event, pageUrl) => scanPageForAudio(pageUrl))

ipcMain.handle('grabber:download', async (_event, items) => {
  if (!Array.isArray(items) || !items.length) return []
  const saved = []
  for (const item of items) {
    saved.push(await downloadGrabberItem(item))
  }
  return saved
})

ipcMain.handle('ytdlp:status', async () => ytdlp.getStatus())

ipcMain.handle('ytdlp:ensure', async (event) => {
  try {
    event.sender.send('ytdlp:progress', {
      phase: 'ensure',
      percent: null,
      speed: null,
      eta: null,
      size: null,
      message: null,
    })
  } catch {
    // ignore
  }
  await ytdlp.ensureYtDlp()
  return ytdlp.getStatus()
})

ipcMain.handle('ytdlp:download', async (event, request) => {
  if (!request || typeof request.url !== 'string') {
    throw new Error('URL is required')
  }
  ensureDir(mediaDir())
  return ytdlp.downloadAudio(request.url, request.name, {
    mediaDir: mediaDir(),
    mediaUrl,
    onProgress: (payload) => {
      try {
        event.sender.send('ytdlp:progress', payload)
      } catch {
        // ignore
      }
    },
  })
})

ipcMain.handle('clips:deleteFile', async (_event, filePath) => {
  if (typeof filePath !== 'string') return false
  const resolved = assertAllowedMediaPath(filePath)
  if (fs.existsSync(resolved)) {
    fs.unlinkSync(resolved)
    return true
  }
  return false
})

const MEDIA_AUDIO_EXTS = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.flac', '.aac', '.webm'])
const MEDIA_TREE_SKIP = new Set(['profiles'])

function toPosixRel(rel) {
  return String(rel || '').replace(/\\/g, '/')
}

function resolveMediaRelative(relativePath) {
  const root = path.resolve(mediaDir())
  const rel = toPosixRel(relativePath).replace(/^\/+/, '')
  const resolved = path.resolve(root, rel || '.')
  const check = path.relative(root, resolved)
  if (check.startsWith('..') || path.isAbsolute(check)) {
    throw new Error('Refusing path outside media folder')
  }
  // Never allow touching the profiles directory via media tree ops
  if (check === 'profiles' || check.startsWith(`profiles${path.sep}`)) {
    throw new Error('Profiles folder is reserved')
  }
  return resolved
}

function listMediaTree(dir, relativeBase = '') {
  let entries = []
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return []
  }

  const folders = []
  const files = []
  for (const entry of entries) {
    if (!entry.name || entry.name.startsWith('.')) continue
    if (!relativeBase && MEDIA_TREE_SKIP.has(entry.name)) continue
    const rel = toPosixRel(relativeBase ? `${relativeBase}/${entry.name}` : entry.name)
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      folders.push({
        type: 'folder',
        name: entry.name,
        relativePath: rel,
        children: listMediaTree(full, rel),
      })
    } else if (entry.isFile() && MEDIA_AUDIO_EXTS.has(path.extname(entry.name).toLowerCase())) {
      files.push({
        type: 'file',
        name: path.parse(entry.name).name,
        fileName: entry.name,
        filePath: full,
        fileUrl: mediaUrl(full),
        relativePath: rel,
      })
    }
  }

  folders.sort((a, b) => a.name.localeCompare(b.name))
  files.sort((a, b) => a.name.localeCompare(b.name))
  return [...folders, ...files]
}

function flattenMediaFiles(nodes, out = []) {
  for (const node of nodes) {
    if (node.type === 'file') {
      out.push({
        name: node.name,
        fileName: node.fileName,
        filePath: node.filePath,
        fileUrl: node.fileUrl,
        relativePath: node.relativePath,
      })
    } else if (node.type === 'folder') {
      flattenMediaFiles(node.children || [], out)
    }
  }
  return out
}

function collectAudioPathsUnder(dir, out = []) {
  let entries = []
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true })
  } catch {
    return out
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) collectAudioPathsUnder(full, out)
    else if (entry.isFile() && MEDIA_AUDIO_EXTS.has(path.extname(entry.name).toLowerCase())) {
      out.push(full)
    }
  }
  return out
}

function uniqueDestPath(dir, fileName) {
  const parsed = path.parse(fileName)
  let candidate = path.join(dir, fileName)
  let i = 1
  while (fs.existsSync(candidate)) {
    candidate = path.join(dir, `${parsed.name}-${i}${parsed.ext}`)
    i += 1
  }
  return candidate
}

ipcMain.handle('media:listTree', async () => {
  ensureDir(mediaDir())
  return listMediaTree(mediaDir())
})

ipcMain.handle('media:listFiles', async () => {
  ensureDir(mediaDir())
  return flattenMediaFiles(listMediaTree(mediaDir()))
})

ipcMain.handle('media:createFolder', async (_event, request) => {
  const parentRel = toPosixRel(request?.parentRelativePath || '')
  const rawName = String(request?.name || '')
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_')
    .trim()
  if (!rawName) throw new Error('Folder name required')
  if (rawName === 'profiles' && !parentRel) throw new Error('Reserved folder name')
  const parent = resolveMediaRelative(parentRel)
  ensureDir(parent)
  const dest = path.join(parent, rawName)
  if (fs.existsSync(dest)) throw new Error('Folder already exists')
  fs.mkdirSync(dest, { recursive: false })
  return {
    relativePath: toPosixRel(parentRel ? `${parentRel}/${rawName}` : rawName),
  }
})

async function removePathWithRetry(target) {
  let lastErr = null
  for (let attempt = 0; attempt < 6; attempt++) {
    try {
      await fs.promises.rm(target, { recursive: true, force: true, maxRetries: 3, retryDelay: 80 })
      if (!fs.existsSync(target)) return
      lastErr = new Error('Path still exists after delete')
    } catch (err) {
      lastErr = err
    }
    await new Promise((resolve) => setTimeout(resolve, 80 * (attempt + 1)))
  }
  throw lastErr instanceof Error ? lastErr : new Error('Failed to delete')
}

ipcMain.handle('media:deleteEntry', async (_event, request) => {
  const rel = toPosixRel(request?.relativePath || '')
  if (!rel) throw new Error('Path required')
  const target = resolveMediaRelative(rel)
  if (!fs.existsSync(target)) {
    throw new Error(`Nothing to delete at “${rel}”`)
  }

  const removedPaths = []
  const stat = fs.statSync(target)
  if (stat.isDirectory()) {
    removedPaths.push(...collectAudioPathsUnder(target))
  } else {
    removedPaths.push(target)
  }

  await removePathWithRetry(target)

  if (fs.existsSync(target)) {
    throw new Error(
      `Could not delete “${rel}”. Close File Explorer windows on that folder and try again.`,
    )
  }

  return { removedPaths }
})

ipcMain.handle('media:moveEntry', async (_event, request) => {
  const fromRel = toPosixRel(request?.fromRelativePath || '')
  const toFolderRel = toPosixRel(request?.toFolderRelativePath || '')
  if (!fromRel) throw new Error('Source path required')

  const fromPath = resolveMediaRelative(fromRel)
  const toDir = resolveMediaRelative(toFolderRel)
  if (!fs.existsSync(fromPath)) throw new Error('Source not found')
  ensureDir(toDir)

  const baseName = path.basename(fromPath)
  // no-op if already in destination
  if (path.resolve(path.dirname(fromPath)) === path.resolve(toDir)) {
    return {
      fromPath,
      toPath: fromPath,
      fileUrl: mediaUrl(fromPath),
      relativePath: fromRel,
      moves: [],
    }
  }

  // Don't move a folder into itself / descendant
  const relInto = path.relative(fromPath, toDir)
  if (relInto === '' || (!relInto.startsWith('..') && !path.isAbsolute(relInto))) {
    throw new Error('Cannot move a folder into itself')
  }

  const destPath = uniqueDestPath(toDir, baseName)
  const stat = fs.statSync(fromPath)
  /** @type {Array<{ fromPath: string, toPath: string, fileUrl: string }>} */
  const moves = []

  if (stat.isFile()) {
    fs.renameSync(fromPath, destPath)
    moves.push({ fromPath, toPath: destPath, fileUrl: mediaUrl(destPath) })
  } else if (stat.isDirectory()) {
    const audios = collectAudioPathsUnder(fromPath)
    for (const oldFile of audios) {
      const toFile = path.join(destPath, path.relative(fromPath, oldFile))
      moves.push({ fromPath: oldFile, toPath: toFile, fileUrl: mediaUrl(toFile) })
    }
    fs.renameSync(fromPath, destPath)
  } else {
    throw new Error('Unsupported entry type')
  }

  const newRel = toPosixRel(
    toFolderRel ? `${toFolderRel}/${path.basename(destPath)}` : path.basename(destPath),
  )

  return {
    fromPath,
    toPath: destPath,
    fileUrl: mediaUrl(destPath),
    relativePath: newRel,
    moves,
  }
})

ipcMain.handle('dialog:confirm', async (_event, request) => {
  const parent = BrowserWindow.getFocusedWindow() || mainWindow
  const { response } = await dialog.showMessageBox(parent ?? undefined, {
    type: 'warning',
    buttons: ['Delete', 'Cancel'],
    defaultId: 0,
    cancelId: 1,
    noLink: true,
    title: typeof request?.title === 'string' ? request.title : 'Confirm',
    message: typeof request?.message === 'string' ? request.message : 'Are you sure?',
    detail:
      typeof request?.detail === 'string'
        ? request.detail
        : 'This removes the file or folder from your media library on disk.',
  })
  return response === 0
})

ipcMain.handle('media:getPath', async () => {
  ensureDir(mediaDir())
  return {
    path: mediaDir(),
    isCustom: Boolean(customMediaPath),
    defaultPath: defaultMediaDir(),
  }
})

ipcMain.handle('media:openFolder', async () => {
  ensureDir(mediaDir())
  return shell.openPath(mediaDir())
})

ipcMain.handle('media:pickFolder', async () => {
  const parent = BrowserWindow.getFocusedWindow() || mainWindow
  const result = await dialog.showOpenDialog(parent ?? undefined, {
    title: 'Choose media folder',
    properties: ['openDirectory', 'createDirectory'],
    defaultPath: mediaDir(),
  })
  if (result.canceled || !result.filePaths.length) return null
  const next = setCustomMediaPath(result.filePaths[0])
  return {
    path: next,
    isCustom: true,
    defaultPath: defaultMediaDir(),
  }
})

/** Prompt + folder picker with no React overlay (avoids blanking the main window). */
ipcMain.handle('media:ensureConfigured', async () => {
  ensureDir(mediaDir())
  if (customMediaPath) {
    return {
      path: mediaDir(),
      isCustom: true,
      defaultPath: defaultMediaDir(),
    }
  }

  const parent = mainWindow
  const { response } = await dialog.showMessageBox(parent ?? undefined, {
    type: 'info',
    buttons: ['Choose folder…', 'Cancel'],
    defaultId: 0,
    cancelId: 1,
    noLink: true,
    title: 'Choose a media folder',
    message: 'Choose a media folder',
    detail:
      'Before importing audio, choose a folder where EZ Soundboard should store clips and profiles.',
  })
  if (response !== 0) return null

  const result = await dialog.showOpenDialog(parent ?? undefined, {
    title: 'Choose media folder',
    properties: ['openDirectory', 'createDirectory'],
    defaultPath: defaultMediaDir(),
  })
  if (result.canceled || !result.filePaths.length) return null

  const next = setCustomMediaPath(result.filePaths[0])
  return {
    path: next,
    isCustom: true,
    defaultPath: defaultMediaDir(),
  }
})

ipcMain.handle('media:resetFolder', async () => {
  const next = clearCustomMediaPath()
  return {
    path: next,
    isCustom: false,
    defaultPath: defaultMediaDir(),
  }
})

ipcMain.handle('board:load', async () => {
  const boardPath = getUserDataPath('board.json')
  if (!fs.existsSync(boardPath)) return null
  try {
    return rewriteClipUrls(JSON.parse(fs.readFileSync(boardPath, 'utf8')))
  } catch {
    return null
  }
})

ipcMain.handle('board:save', async (_event, board) => {
  const boardPath = getUserDataPath('board.json')
  const nextSize = normalizeWindowSize(board?.windowSize)
  if (nextSize) windowSize = nextSize
  fs.writeFileSync(boardPath, JSON.stringify(board, null, 2), 'utf8')
  return true
})

ipcMain.handle('window:setSize', async (_event, size) => {
  applyWindowSize(size)
})

ipcMain.handle('profiles:list', async () => {
  ensureDir(profilesDir())
  return fs
    .readdirSync(profilesDir())
    .filter((f) => f.endsWith('.json'))
    .map((file) => {
      try {
        const raw = JSON.parse(fs.readFileSync(path.join(profilesDir(), file), 'utf8'))
        return {
          id: raw.id || path.parse(file).name,
          name: raw.name || path.parse(file).name,
          updatedAt: raw.updatedAt || '',
        }
      } catch {
        return null
      }
    })
    .filter(Boolean)
    .sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)))
})

ipcMain.handle('profiles:save', async (_event, name, board) => {
  ensureDir(profilesDir())
  const requestedId =
    board && typeof board.activeProfileId === 'string' && board.activeProfileId
      ? board.activeProfileId
      : null
  const id =
    requestedId && fs.existsSync(path.join(profilesDir(), `${requestedId}.json`))
      ? requestedId
      : randomUUID()
  const updatedAt = new Date().toISOString()
  const payload = {
    id,
    name: String(name || 'Profile').trim() || 'Profile',
    updatedAt,
    board: {
      ...board,
      activeProfileId: id,
      activeProfileName: String(name || 'Profile').trim() || 'Profile',
    },
  }
  fs.writeFileSync(path.join(profilesDir(), `${id}.json`), JSON.stringify(payload, null, 2), 'utf8')
  return { id, name: payload.name, updatedAt }
})

ipcMain.handle('profiles:load', async (_event, id) => {
  const file = path.join(profilesDir(), `${id}.json`)
  if (!fs.existsSync(file)) throw new Error('Profile not found')
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
  const board = rewriteClipUrls(raw.board)
  board.activeProfileId = raw.id
  board.activeProfileName = raw.name
  return board
})

ipcMain.handle('profiles:rename', async (_event, id, name) => {
  const file = path.join(profilesDir(), `${id}.json`)
  if (!fs.existsSync(file)) throw new Error('Profile not found')
  const nextName = String(name || '').trim()
  if (!nextName) throw new Error('Profile name required')
  const raw = JSON.parse(fs.readFileSync(file, 'utf8'))
  const updatedAt = new Date().toISOString()
  const payload = {
    ...raw,
    id: raw.id || id,
    name: nextName,
    updatedAt,
    board: raw.board
      ? {
          ...raw.board,
          activeProfileId: raw.id || id,
          activeProfileName: nextName,
        }
      : raw.board,
  }
  fs.writeFileSync(file, JSON.stringify(payload, null, 2), 'utf8')
  return { id: payload.id, name: payload.name, updatedAt }
})

ipcMain.handle('profiles:delete', async (_event, id) => {
  const file = path.join(profilesDir(), `${id}.json`)
  if (fs.existsSync(file)) {
    fs.unlinkSync(file)
    return true
  }
  return false
})

ipcMain.handle('hotkeys:sync', async (_event, payload) => {
  hotkeyState = {
    padCombos: Array.isArray(payload?.padCombos) ? payload.padCombos.filter(Boolean) : [],
    sceneCycleCombo: typeof payload?.sceneCycleCombo === 'string' ? payload.sceneCycleCombo : null,
  }
  applyGlobalHotkeys()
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
    extended: true,
    sceneName: typeof info?.sceneName === 'string' ? info.sceneName : widgetInfo.sceneName,
    sceneIndex: typeof info?.sceneIndex === 'number' ? info.sceneIndex : widgetInfo.sceneIndex,
    sceneCount: typeof info?.sceneCount === 'number' ? info.sceneCount : widgetInfo.sceneCount,
    sceneNames: Array.isArray(info?.sceneNames)
      ? info.sceneNames.filter((n) => typeof n === 'string')
      : widgetInfo.sceneNames,
    sceneColors: Array.isArray(info?.sceneColors)
      ? info.sceneColors.map((c) => (typeof c === 'string' ? c : null))
      : widgetInfo.sceneColors,
    sceneCycleCombo:
      typeof info?.sceneCycleCombo === 'string' ? info.sceneCycleCombo : null,
    cols: typeof info?.cols === 'number' ? info.cols : widgetInfo.cols,
    rows: typeof info?.rows === 'number' ? info.rows : widgetInfo.rows,
    pads: Array.isArray(info?.pads)
      ? info.pads
          .filter((p) => p && typeof p.id === 'string')
          .map((p) => ({
            id: p.id,
            name: typeof p.name === 'string' ? p.name : 'Pad',
            empty: Boolean(p.empty),
            color: typeof p.color === 'string' ? p.color : null,
          }))
      : widgetInfo.pads,
    zoom: normalizeWidgetZoom(
      typeof info?.zoom === 'number' ? info.zoom : widgetInfo.zoom,
    ),
  }

  const nextPos =
    info?.position &&
    typeof info.position.x === 'number' &&
    typeof info.position.y === 'number' &&
    !Number.isNaN(info.position.x) &&
    !Number.isNaN(info.position.y)
      ? { x: Math.round(info.position.x), y: Math.round(info.position.y) }
      : null
  const positionChanged =
    nextPos &&
    (!widgetPosition || widgetPosition.x !== nextPos.x || widgetPosition.y !== nextPos.y)
  if (nextPos) widgetPosition = nextPos

  if (!widgetInfo.visible) {
    closeWidgetWindow()
    return
  }
  createWidgetWindow()
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    if (positionChanged) placeWidgetFromSaved()
    applyWidgetBounds()
    widgetWindow.webContents.send('widget:info', widgetInfo)
  }
})

ipcMain.handle('widget:getInfo', async () => widgetInfo)

ipcMain.handle('widget:triggerPad', async (_event, padId) => {
  if (typeof padId !== 'string' || !padId) return
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('widget:pad', padId)
  }
})

ipcMain.handle('widget:flash', async (_event, padId) => {
  if (typeof padId !== 'string' || !padId) return
  if (widgetWindow && !widgetWindow.isDestroyed()) {
    widgetWindow.webContents.send('widget:flash', padId)
  }
})

ipcMain.handle('widget:setExpanded', async (_event, expanded) => {
  widgetExpanded = Boolean(expanded)
  applyWidgetBounds()
  return widgetExpanded
})

ipcMain.handle('widget:setZoom', async (_event, zoom) => {
  const next = normalizeWidgetZoom(zoom)
  if (widgetInfo.zoom !== next) {
    widgetInfo = { ...widgetInfo, zoom: next }
    applyWidgetBounds()
    if (widgetWindow && !widgetWindow.isDestroyed()) {
      widgetWindow.webContents.send('widget:info', widgetInfo)
    }
  }
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('widget:zoom', next)
  }
  return next
})
