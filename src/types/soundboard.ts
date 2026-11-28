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

export interface MediaLibraryItem {
  name: string
  fileName: string
  filePath: string
  fileUrl: string
  relativePath?: string
}

export type MediaTreeNode =
  | {
      type: 'folder'
      name: string
      relativePath: string
      children: MediaTreeNode[]
    }
  | {
      type: 'file'
      name: string
      fileName: string
      filePath: string
      fileUrl: string
      relativePath: string
    }

export interface MediaPathMove {
  fromPath: string
  toPath: string
  fileUrl: string
}

export interface MediaMoveResult {
  fromPath: string
  toPath: string
  fileUrl: string
  relativePath: string
  moves: MediaPathMove[]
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
  /** Always true — mini pads are part of the scene widget */
  sceneWidgetExtended: boolean
  /** Compact widget top-left; null uses OS default placement */
  sceneWidgetPosition: { x: number; y: number } | null
  /** Mini-pad scale on the scene widget (1 / 1.25 / 1.5) */
  sceneWidgetZoom: WidgetZoom
  /** Main window size; null uses default 1100×780 */
  windowSize: { width: number; height: number } | null
  /** HTMLAudio / WebAudio output device id; empty/null = system default */
  outputDeviceId?: string | null
  /** Route a local audio input (e.g. VB-Cable) into the Discord bot mix */
  discordFunnelEnabled?: boolean
  discordFunnelDeviceId?: string | null
  /** 0–1 funnel level into Discord (default 1) */
  discordFunnelVolume?: number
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

export interface GrabberAudioItem {
  url: string
  title: string
  duration: number | null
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

/** Discrete mini-pad zoom steps on the scene widget */
export const WIDGET_ZOOM_STEPS = [1, 1.25, 1.5] as const
export type WidgetZoom = (typeof WIDGET_ZOOM_STEPS)[number]
export const DEFAULT_WIDGET_ZOOM: WidgetZoom = 1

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
  zoom: WidgetZoom
}

export interface GlobalHotkeyPayload {
  type: 'pad' | 'scene'
  combo: string
}

export interface HotkeySyncPayload {
  padCombos: string[]
  sceneCycleCombo: string | null
}

export interface YtdlpProgressPayload {
  phase: 'ensure' | 'title' | 'download' | 'extract' | 'done' | string
  percent: number | null
  speed?: string | null
  eta?: string | null
  size?: string | null
  message?: string | null
}

export interface EzApi {
  getVersion: () => Promise<string>
  pickSources: () => Promise<PickedSource[]>
  importClip: (request: ImportClipRequest) => Promise<ImportedClipPayload>
  pickLocalFiles: () => Promise<ImportedClipPayload[]>
  downloadFromUrl: (url: string) => Promise<ImportedClipPayload>
  scanPageForAudio: (pageUrl: string) => Promise<GrabberAudioItem[]>
  downloadGrabberItems: (items: GrabberAudioItem[]) => Promise<ImportedClipPayload[]>
  ytdlpStatus: () => Promise<{ installed: boolean; path: string | null; toolsDir: string; ffmpeg: boolean }>
  ytdlpEnsure: () => Promise<{ installed: boolean; path: string | null; toolsDir: string; ffmpeg: boolean }>
  ytdlpDownload: (request: { url: string; name?: string | null }) => Promise<ImportedClipPayload>
  onYtdlpProgress: (cb: (payload: YtdlpProgressPayload) => void) => () => void
  deleteClipFile: (filePath: string) => Promise<boolean>
  loadBoard: () => Promise<SoundboardState | null>
  saveBoard: (board: SoundboardState) => Promise<boolean>
  openExternal: (url: string) => Promise<void>
  confirmDialog: (request: { title?: string; message: string }) => Promise<boolean>
  getMediaPath: () => Promise<MediaPathInfo>
  listMediaFiles: () => Promise<MediaLibraryItem[]>
  listMediaTree: () => Promise<MediaTreeNode[]>
  createMediaFolder: (request: {
    parentRelativePath?: string
    name: string
  }) => Promise<{ relativePath: string }>
  deleteMediaEntry: (request: {
    relativePath: string
  }) => Promise<{ removedPaths: string[] }>
  moveMediaEntry: (request: {
    fromRelativePath: string
    toFolderRelativePath?: string
  }) => Promise<MediaMoveResult>
  openMediaFolder: () => Promise<string>
  pickMediaFolder: () => Promise<MediaPathInfo | null>
  ensureMediaConfigured: () => Promise<MediaPathInfo | null>
  resetMediaFolder: () => Promise<MediaPathInfo>
  listProfiles: () => Promise<ProfileInfo[]>
  saveProfile: (name: string, board: SoundboardState) => Promise<ProfileInfo>
  loadProfile: (id: string) => Promise<SoundboardState>
  renameProfile: (id: string, name: string) => Promise<ProfileInfo>
  deleteProfile: (id: string) => Promise<boolean>
  syncGlobalHotkeys: (payload: HotkeySyncPayload) => Promise<void>
  setSceneWidgetVisible: (visible: boolean) => Promise<boolean>
  updateSceneWidget: (info: SceneWidgetInfo) => Promise<void>
  onSceneWidgetInfo: (cb: (info: SceneWidgetInfo) => void) => () => void
  triggerWidgetPad: (padId: string) => Promise<void>
  setWidgetExpanded: (expanded: boolean) => Promise<void>
  setWidgetZoom: (zoom: WidgetZoom) => Promise<WidgetZoom>
  flashWidgetPad: (padId: string) => Promise<void>
  onWidgetPad: (cb: (padId: string) => void) => () => void
  onWidgetFlash: (cb: (padId: string) => void) => () => void
  onWidgetPosition: (cb: (position: SceneWidgetPosition) => void) => () => void
  onWidgetZoom: (cb: (zoom: WidgetZoom) => void) => () => void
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
  discordGetStatus: () => Promise<import('../lib/discordConfig').DiscordStatus | null>
  discordGetConfig: () => Promise<{
    relayUrl?: string
    inviteUrl?: string | null
    error?: string
  } | null>
  discordLogin: () => Promise<import('../lib/discordConfig').DiscordStatus>
  discordLogout: () => Promise<import('../lib/discordConfig').DiscordStatus>
  discordJoin: (force?: boolean) => Promise<import('../lib/discordConfig').DiscordStatus>
  discordLeave: () => Promise<import('../lib/discordConfig').DiscordStatus>
  discordSetMuted: (muted: boolean) => Promise<import('../lib/discordConfig').DiscordStatus>
  discordSendPcm: (pcm: ArrayBuffer | SharedArrayBuffer | Uint8Array) => void
  readMediaBytes: (fileUrl: string) => Promise<ArrayBuffer | null>
  onDiscordStatus: (cb: (payload: import('../lib/discordConfig').DiscordStatus) => void) => () => void
  discordRelayGetStatus: () => Promise<import('../lib/discordConfig').DiscordRelayStatus | null>
  discordRelaySaveAndStart: (creds: {
    clientId: string
    clientSecret: string
    botToken: string
  }) => Promise<import('../lib/discordConfig').DiscordRelayStatus | null>
  discordRelayStart: () => Promise<import('../lib/discordConfig').DiscordRelayStatus | null>
  discordRelayStop: () => Promise<import('../lib/discordConfig').DiscordRelayStatus | null>
  discordRelayClear: () => Promise<import('../lib/discordConfig').DiscordRelayStatus | null>
  onDiscordRelayStatus: (
    cb: (payload: import('../lib/discordConfig').DiscordRelayStatus) => void,
  ) => () => void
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
