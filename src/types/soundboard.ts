import type { Locale } from '../i18n/locales'

export type ClipSource = 'local' | 'url'
export type GridLayout = '3x3'

/** Numpad 3×3 order (visual top→bottom, left→right). */
export const NUMPAD_3X3 = ['7', '8', '9', '4', '5', '6', '1', '2', '3'] as const
export type NumpadKey = (typeof NUMPAD_3X3)[number]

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
  /** Fixed numpad key for this slot */
  hotkey: NumpadKey
  clip: SoundClip | null
}

export interface SoundboardState {
  version: number
  masterVolume: number
  locale: Locale
  gridLayout: GridLayout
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
