const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('ezApi', {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  pickSources: () => ipcRenderer.invoke('clips:pickSources'),
  importClip: (request) => ipcRenderer.invoke('clips:import', request),
  pickLocalFiles: () => ipcRenderer.invoke('clips:pickLocalFiles'),
  downloadFromUrl: (url) => ipcRenderer.invoke('clips:downloadFromUrl', url),
  scanPageForAudio: (pageUrl) => ipcRenderer.invoke('grabber:scan', pageUrl),
  downloadGrabberItems: (items) => ipcRenderer.invoke('grabber:download', items),
  ytdlpStatus: () => ipcRenderer.invoke('ytdlp:status'),
  ytdlpEnsure: () => ipcRenderer.invoke('ytdlp:ensure'),
  ytdlpDownload: (request) => ipcRenderer.invoke('ytdlp:download', request),
  onYtdlpProgress: (cb) => {
    const listener = (_event, payload) => cb(payload)
    ipcRenderer.on('ytdlp:progress', listener)
    return () => ipcRenderer.removeListener('ytdlp:progress', listener)
  },
  deleteClipFile: (filePath) => ipcRenderer.invoke('clips:deleteFile', filePath),
  loadBoard: () => ipcRenderer.invoke('board:load'),
  saveBoard: (board) => ipcRenderer.invoke('board:save', board),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  confirmDialog: (request) => ipcRenderer.invoke('dialog:confirm', request),
  getMediaPath: () => ipcRenderer.invoke('media:getPath'),
  listMediaFiles: () => ipcRenderer.invoke('media:listFiles'),
  listMediaTree: () => ipcRenderer.invoke('media:listTree'),
  createMediaFolder: (request) => ipcRenderer.invoke('media:createFolder', request),
  deleteMediaEntry: (request) => ipcRenderer.invoke('media:deleteEntry', request),
  moveMediaEntry: (request) => ipcRenderer.invoke('media:moveEntry', request),
  openMediaFolder: () => ipcRenderer.invoke('media:openFolder'),
  pickMediaFolder: () => ipcRenderer.invoke('media:pickFolder'),
  ensureMediaConfigured: () => ipcRenderer.invoke('media:ensureConfigured'),
  resetMediaFolder: () => ipcRenderer.invoke('media:resetFolder'),
  listProfiles: () => ipcRenderer.invoke('profiles:list'),
  saveProfile: (name, board) => ipcRenderer.invoke('profiles:save', name, board),
  loadProfile: (id) => ipcRenderer.invoke('profiles:load', id),
  renameProfile: (id, name) => ipcRenderer.invoke('profiles:rename', id, name),
  deleteProfile: (id) => ipcRenderer.invoke('profiles:delete', id),
  syncGlobalHotkeys: (payload) => ipcRenderer.invoke('hotkeys:sync', payload),
  setSceneWidgetVisible: (visible) => ipcRenderer.invoke('widget:setVisible', visible),
  updateSceneWidget: (info) => ipcRenderer.invoke('widget:update', info),
  onSceneWidgetInfo: (cb) => {
    const listener = (_event, info) => cb(info)
    ipcRenderer.on('widget:info', listener)
    void ipcRenderer.invoke('widget:getInfo').then((info) => cb(info))
    return () => ipcRenderer.removeListener('widget:info', listener)
  },
  triggerWidgetPad: (padId) => ipcRenderer.invoke('widget:triggerPad', padId),
  setWidgetExpanded: (expanded) => ipcRenderer.invoke('widget:setExpanded', expanded),
  setWidgetZoom: (zoom) => ipcRenderer.invoke('widget:setZoom', zoom),
  flashWidgetPad: (padId) => ipcRenderer.invoke('widget:flash', padId),
  onWidgetPad: (cb) => {
    const listener = (_event, padId) => cb(padId)
    ipcRenderer.on('widget:pad', listener)
    return () => ipcRenderer.removeListener('widget:pad', listener)
  },
  onWidgetFlash: (cb) => {
    const listener = (_event, padId) => cb(padId)
    ipcRenderer.on('widget:flash', listener)
    return () => ipcRenderer.removeListener('widget:flash', listener)
  },
  onWidgetPosition: (cb) => {
    const listener = (_event, position) => cb(position)
    ipcRenderer.on('widget:position', listener)
    return () => ipcRenderer.removeListener('widget:position', listener)
  },
  onWidgetZoom: (cb) => {
    const listener = (_event, zoom) => cb(zoom)
    ipcRenderer.on('widget:zoom', listener)
    return () => ipcRenderer.removeListener('widget:zoom', listener)
  },
  setWindowSize: (size) => ipcRenderer.invoke('window:setSize', size),
  onWindowSize: (cb) => {
    const listener = (_event, size) => cb(size)
    ipcRenderer.on('window:size', listener)
    return () => ipcRenderer.removeListener('window:size', listener)
  },
  onQuitPrompt: (handler) => {
    const listener = async () => {
      try {
        const result = await handler()
        ipcRenderer.send('app:quit-prompt-result', result)
      } catch {
        ipcRenderer.send('app:quit-prompt-result', { shouldPrompt: false })
      }
    }
    ipcRenderer.on('app:quit-prompt', listener)
    return () => ipcRenderer.removeListener('app:quit-prompt', listener)
  },
  onQuitAskProfileName: (handler) => {
    const listener = async (_event, labels) => {
      try {
        const name = await handler(labels || {})
        ipcRenderer.send('app:quit-name-result', { name: name ?? null })
      } catch {
        ipcRenderer.send('app:quit-name-result', { name: null })
      }
    }
    ipcRenderer.on('app:quit-ask-name', listener)
    return () => ipcRenderer.removeListener('app:quit-ask-name', listener)
  },
  onQuitSaveProfile: (handler) => {
    const listener = async (_event, payload) => {
      try {
        await handler(payload || {})
        ipcRenderer.send('app:quit-save-result', { ok: true })
      } catch (err) {
        ipcRenderer.send('app:quit-save-result', {
          ok: false,
          error: err instanceof Error ? err.message : String(err),
        })
      }
    }
    ipcRenderer.on('app:quit-save-profile', listener)
    return () => ipcRenderer.removeListener('app:quit-save-profile', listener)
  },
  onGlobalHotkey: (cb) => {
    const listener = (_event, payload) => cb(payload)
    ipcRenderer.on('hotkeys:fire', listener)
    return () => ipcRenderer.removeListener('hotkeys:fire', listener)
  },
  discordGetStatus: () => ipcRenderer.invoke('discord:getStatus'),
  discordGetConfig: () => ipcRenderer.invoke('discord:getConfig'),
  discordLogin: () => ipcRenderer.invoke('discord:login'),
  discordLogout: () => ipcRenderer.invoke('discord:logout'),
  discordJoin: (force) => ipcRenderer.invoke('discord:join', force),
  discordLeave: () => ipcRenderer.invoke('discord:leave'),
  discordSetMuted: (muted) => ipcRenderer.invoke('discord:setMuted', muted),
  discordSendPcm: (pcm) => ipcRenderer.send('discord:pcm', pcm),
  readMediaBytes: (fileUrl) => ipcRenderer.invoke('media:readBytes', fileUrl),
  onDiscordStatus: (cb) => {
    const listener = (_event, payload) => cb(payload)
    ipcRenderer.on('discord:status', listener)
    return () => ipcRenderer.removeListener('discord:status', listener)
  },
  discordRelayGetStatus: () => ipcRenderer.invoke('discord:relayGetStatus'),
  discordRelaySaveAndStart: (creds) => ipcRenderer.invoke('discord:relaySaveAndStart', creds),
  discordRelayStart: () => ipcRenderer.invoke('discord:relayStart'),
  discordRelayStop: () => ipcRenderer.invoke('discord:relayStop'),
  discordRelayClear: () => ipcRenderer.invoke('discord:relayClear'),
  onDiscordRelayStatus: (cb) => {
    const listener = (_event, payload) => cb(payload)
    ipcRenderer.on('discord:relayStatus', listener)
    return () => ipcRenderer.removeListener('discord:relayStatus', listener)
  },
})
