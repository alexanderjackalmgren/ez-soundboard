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
  id: string
  /** Combo string: "Numpad1" or "Ctrl+Numpad1" / "Alt+Numpad1" / "Shift+Numpad1", or null */
  hotkey: string | null
  clip: SoundClip | null
}

export interface Scene {
  id: string
  name: string
  rows: number
  cols: number
  pads: PadSlot[]
}

export interface AmbienceTrack {
  id: string
  name: string
  filePath: string
  fileUrl: string
  source: ClipSource
  sourceUrl?: string
  volume: number
}

export interface SoundboardState {
  version: number
  masterVolume: number
  ambienceVolume: number
  locale: Locale
  activeSceneId: string
  scenes: Scene[]
  /** One combo that cycles scenes first → last → first */
  sceneCycleCombo: string | null
  ambience: AmbienceTrack[]
  sceneWidgetVisible: boolean
}

export interface ImportedClipPayload {
  name: string
  filePath: string
  fileUrl: string
  source: ClipSource
  sourceUrl?: string
}

export interface SceneWidgetInfo {
  visible: boolean
  sceneName: string
  sceneIndex: number
  sceneCount: number
}

export interface EzApi {
  getVersion: () => Promise<string>
  pickLocalFiles: () => Promise<ImportedClipPayload[]>
  downloadFromUrl: (url: string) => Promise<ImportedClipPayload>
  deleteClipFile: (filePath: string) => Promise<boolean>
  loadBoard: () => Promise<SoundboardState | null>
  saveBoard: (board: SoundboardState) => Promise<boolean>
  openExternal: (url: string) => Promise<void>
  setSceneWidgetVisible: (visible: boolean) => Promise<boolean>
  updateSceneWidget: (info: SceneWidgetInfo) => Promise<void>
  onSceneWidgetInfo: (cb: (info: SceneWidgetInfo) => void) => () => void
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
export const MAX_SCENES = 12
