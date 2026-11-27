import type { Locale } from '../i18n/locales'

export type ClipSource = 'local' | 'url'

export interface SoundClip {
  id: string
  name: string
  filePath: string
  fileUrl: string
  source: ClipSource
  sourceUrl?: string
  volume: number
}

export interface PadSlot {
  /** Stable pad identity */
  id: string
  /** KeyboardEvent.code or null if unbound */
  hotkey: string | null
  clip: SoundClip | null
}

export interface SoundboardState {
  version: number
  masterVolume: number
  locale: Locale
  rows: number
  cols: number
  pads: PadSlot[]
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

export const MIN_ROWS = 1
export const MIN_COLS = 1
export const MAX_ROWS = 8
export const MAX_COLS = 8
