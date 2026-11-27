export type ClipSource = 'local' | 'url'

export interface SoundClip {
  id: string
  name: string
  filePath: string
  fileUrl: string
  source: ClipSource
  sourceUrl?: string
  volume: number
  /** Numpad key: '0'-'9', '*', '-', '+', '.', Enter mapped as 'Enter' */
  hotkey: string | null
  color?: string
}

export interface SoundboardState {
  version: number
  masterVolume: number
  clips: SoundClip[]
}

export interface ImportedClipPayload {
  name: string
  filePath: string
  fileUrl: string
  source: ClipSource
  sourceUrl?: string
}

export interface EzApi {
  getVersion: () => Promise<string>
  pickLocalFiles: () => Promise<ImportedClipPayload[]>
  downloadFromUrl: (url: string) => Promise<ImportedClipPayload>
  deleteClipFile: (filePath: string) => Promise<boolean>
  loadBoard: () => Promise<SoundboardState | null>
  saveBoard: (board: SoundboardState) => Promise<boolean>
  openExternal: (url: string) => Promise<void>
}

declare global {
  interface Window {
    ezApi?: EzApi
  }
}
