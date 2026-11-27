const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('ezApi', {
  getVersion: () => ipcRenderer.invoke('app:getVersion'),
  pickLocalFiles: () => ipcRenderer.invoke('clips:pickLocalFiles'),
  downloadFromUrl: (url) => ipcRenderer.invoke('clips:downloadFromUrl', url),
  deleteClipFile: (filePath) => ipcRenderer.invoke('clips:deleteFile', filePath),
  loadBoard: () => ipcRenderer.invoke('board:load'),
  saveBoard: (board) => ipcRenderer.invoke('board:save', board),
  openExternal: (url) => ipcRenderer.invoke('shell:openExternal', url),
})
