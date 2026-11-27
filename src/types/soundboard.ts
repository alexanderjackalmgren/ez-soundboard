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
  /** Optional pastel tint for visual cueing */
  color?: string | null
}

export interface Scene {
  id: string
  name: string
  rows: number
  cols: number
  pads: PadSlot[]
  /** Optional pastel tint for the scene tab */
  color?: string | null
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
  /** Larger always-on-top widget with tiny pad trigger buttons */
  sceneWidgetExtended: boolean
  /** Compact widget top-left; null uses OS default placement */
  sceneWidgetPosition: { x: number; y: number } | null
  /** Main window size; null uses default 1100×780 */
  windowSize: { width: number; height: number } | null
  activeProfileId?: string | null
  activeProfileName?: string | null
}

export interface ImportedClipPayload {
  name: string
  filePath: string
  fileUrl: string
  source: ClipSource
  sourceUrl?: string
}

export interface PickedSource {
  path: string
  defaultName: string
}

export interface ImportClipRequest {
  sourcePath: string
  name: string
  /** If true, move source into media folder; otherwise copy */
  move: boolean
}

export interface ProfileInfo {
  id: string
  name: string
  updatedAt: string
}

export interface MediaPathInfo {
  path: string
  isCustom: boolean
  defaultPath: string
}

export interface SceneWidgetPad {
  id: string
  name: string
  empty: boolean
  color: string | null
}

export interface SceneWidgetPosition {
  x: number
  y: number
}

export interface WindowSize {
  width: number
  height: number
}

export interface SceneWidgetInfo {
  visible: boolean
  extended: boolean
  sceneName: string
  sceneIndex: number
  sceneCount: number
  sceneNames: string[]
  sceneColors: Array<string | null>
  sceneCycleCombo: string | null
  cols: number
  rows: number
  pads: SceneWidgetPad[]
  position: SceneWidgetPosition | null
}

export interface GlobalHotkeyPayload {
  type: 'pad' | 'scene'
  combo: string
}

export interface HotkeySyncPayload {
  padCombos: string[]
  sceneCycleCombo: string | null
}

export interface EzApi {
  getVersion: () => Promise<string>
  pickSources: () => Promise<PickedSource[]>
  importClip: (request: ImportClipRequest) => Promise<ImportedClipPayload>
  pickLocalFiles: () => Promise<ImportedClipPayload[]>
  downloadFromUrl: (url: string) => Promise<ImportedClipPayload>
  deleteClipFile: (filePath: string) => Promise<boolean>
  loadBoard: () => Promise<SoundboardState | null>
  saveBoard: (board: SoundboardState) => Promise<boolean>
  openExternal: (url: string) => Promise<void>
  getMediaPath: () => Promise<MediaPathInfo>
  openMediaFolder: () => Promise<string>
  pickMediaFolder: () => Promise<MediaPathInfo | null>
  ensureMediaConfigured: () => Promise<MediaPathInfo | null>
  resetMediaFolder: () => Promise<MediaPathInfo>
  listProfiles: () => Promise<ProfileInfo[]>
  saveProfile: (name: string, board: SoundboardState) => Promise<ProfileInfo>
  loadProfile: (id: string) => Promise<SoundboardState>
  deleteProfile: (id: string) => Promise<boolean>
  syncGlobalHotkeys: (payload: HotkeySyncPayload) => Promise<void>
  setSceneWidgetVisible: (visible: boolean) => Promise<boolean>
  updateSceneWidget: (info: SceneWidgetInfo) => Promise<void>
  onSceneWidgetInfo: (cb: (info: SceneWidgetInfo) => void) => () => void
  triggerWidgetPad: (padId: string) => Promise<void>
  setWidgetExpanded: (expanded: boolean) => Promise<void>
  onWidgetPad: (cb: (padId: string) => void) => () => void
  onWidgetPosition: (cb: (position: SceneWidgetPosition) => void) => () => void
  setWindowSize: (size: WindowSize | null) => Promise<void>
  onWindowSize: (cb: (size: WindowSize) => void) => () => void
  onQuitPrompt: (handler: () => QuitPromptState | Promise<QuitPromptState>) => () => void
  onQuitAskProfileName: (
    handler: (labels: { prompt?: string; defaultName?: string }) => string | null | Promise<string | null>,
  ) => () => void
  onQuitSaveProfile: (
    handler: (payload: { name?: string; asNew?: boolean }) => void | Promise<void>,
  ) => () => void
  onGlobalHotkey: (cb: (payload: GlobalHotkeyPayload) => void) => () => void
}

export interface QuitPromptLabels {
  title: string
  message: string
  detail: string
  update: string
  saveAs: string
  dontSave: string
  cancel: string
  saveAsPrompt: string
  defaultName: string
}

export interface QuitPromptState {
  shouldPrompt: boolean
  hasActiveProfile: boolean
  profileName: string | null
  labels: QuitPromptLabels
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
