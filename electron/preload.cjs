const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('ezApi', {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  pickSources: () => ipcRenderer.invoke('clips:pickSources'),
  importClip: (request) => ipcRenderer.invoke('clips:import', request),
  pickLocalFiles: () => ipcRenderer.invoke('clips:pickLocalFiles'),
  downloadFromUrl: (url) => ipcRenderer.invoke('clips:downloadFromUrl', url),
  deleteClipFile: (filePath) => ipcRenderer.invoke('clips:deleteFile', filePath),
  loadBoard: () => ipcRenderer.invoke('board:load'),
  saveBoard: (board) => ipcRenderer.invoke('board:save', board),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
  getMediaPath: () => ipcRenderer.invoke('media:getPath'),
  openMediaFolder: () => ipcRenderer.invoke('media:openFolder'),
  pickMediaFolder: () => ipcRenderer.invoke('media:pickFolder'),
  ensureMediaConfigured: () => ipcRenderer.invoke('media:ensureConfigured'),
  resetMediaFolder: () => ipcRenderer.invoke('media:resetFolder'),
  listProfiles: () => ipcRenderer.invoke('profiles:list'),
  saveProfile: (name, board) => ipcRenderer.invoke('profiles:save', name, board),
  loadProfile: (id) => ipcRenderer.invoke('profiles:load', id),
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
  onWidgetPad: (cb) => {
    const listener = (_event, padId) => cb(padId)
    ipcRenderer.on('widget:pad', listener)
    return () => ipcRenderer.removeListener('widget:pad', listener)
  },
  onWidgetPosition: (cb) => {
    const listener = (_event, position) => cb(position)
    ipcRenderer.on('widget:position', listener)
    return () => ipcRenderer.removeListener('widget:position', listener)
  },
  setWindowSize: (size) => ipcRenderer.invoke('window:setSize', size),
  onWindowSize: (cb) => {
    const listener = (_event, size) => cb(size)
    ipcRenderer.on('window:size', listener)
    return () => ipcRenderer.removeListener('window:size', listener)
  },
  onGlobalHotkey: (cb) => {
    const listener = (_event, payload) => cb(payload)
    ipcRenderer.on('hotkeys:fire', listener)
    return () => ipcRenderer.removeListener('hotkeys:fire', listener)
  },
})
