import { isLocale, type Locale } from '../i18n/locales'
import { createId } from './id'
import { DEFAULT_3X3_HOTKEYS, normalizeHotkey } from './hotkeys'
import { isPastelColor } from './pastels'
import {
  DEFAULT_WIDGET_ZOOM,
  MAX_COLS,
  MAX_ROWS,
  MAX_SCENES,
  WIDGET_ZOOM_STEPS,
  type AmbienceTrack,
  type PadSlot,
  type Scene,
  type SoundClip,
  type SoundboardState,
  type WidgetZoom,
} from '../types/soundboard'

export const BOARD_VERSION = 12

export function emptyPad(hotkey: string | null = null): PadSlot {
  return { id: createId(), hotkey, clip: null, color: null }
}

export function createDefaultPads(): PadSlot[] {
  return DEFAULT_3X3_HOTKEYS.map((hotkey) => emptyPad(hotkey))
}

export function createScene(name: string, withDefaultHotkeys = true): Scene {
  return {
    id: createId(),
    name,
    rows: 3,
    cols: 3,
    color: null,
    pads: withDefaultHotkeys ? createDefaultPads() : Array.from({ length: 9 }, () => emptyPad()),
  }
}

export function emptyBoard(): SoundboardState {
  const scene = createScene('Scene 1', true)
  return {
    version: BOARD_VERSION,
    masterVolume: 0.85,
    ambienceVolume: 0.7,
    locale: 'en',
    activeSceneId: scene.id,
    scenes: [scene],
    sceneCycleCombo: null,
    ambience: [],
    sceneWidgetVisible: true,
    sceneWidgetExtended: true,
    sceneWidgetPosition: null,
    sceneWidgetZoom: DEFAULT_WIDGET_ZOOM,
    windowSize: null,
    outputDeviceId: null,
    discordFunnelEnabled: false,
    discordFunnelDeviceId: null,
    discordFunnelVolume: 1,
  }
}

function migrateWidgetZoom(value: unknown): WidgetZoom {
  if (typeof value === 'number' && (WIDGET_ZOOM_STEPS as readonly number[]).includes(value)) {
    return value as WidgetZoom
  }
  return DEFAULT_WIDGET_ZOOM
}

function migrateWidgetPosition(value: unknown): { x: number; y: number } | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as { x?: unknown; y?: unknown }
  if (typeof raw.x !== 'number' || typeof raw.y !== 'number') return null
  if (Number.isNaN(raw.x) || Number.isNaN(raw.y)) return null
  return { x: Math.round(raw.x), y: Math.round(raw.y) }
}

const MIN_WINDOW_WIDTH = 800
const MIN_WINDOW_HEIGHT = 560

function migrateWindowSize(value: unknown): { width: number; height: number } | null {
  if (!value || typeof value !== 'object') return null
  const raw = value as { width?: unknown; height?: unknown }
  if (typeof raw.width !== 'number' || typeof raw.height !== 'number') return null
  if (Number.isNaN(raw.width) || Number.isNaN(raw.height)) return null
  return {
    width: Math.max(MIN_WINDOW_WIDTH, Math.round(raw.width)),
    height: Math.max(MIN_WINDOW_HEIGHT, Math.round(raw.height)),
  }
}

export function getActiveScene(board: SoundboardState): Scene {
  return board.scenes.find((s) => s.id === board.activeSceneId) ?? board.scenes[0]
}

export function mapActiveScene(
  board: SoundboardState,
  mapper: (scene: Scene) => Scene,
): SoundboardState {
  const activeId = board.activeSceneId
  return {
    ...board,
    scenes: board.scenes.map((s) => (s.id === activeId ? mapper(s) : s)),
  }
}

export function addRow(pads: PadSlot[], rows: number, cols: number): { pads: PadSlot[]; rows: number } {
  const nextRows = Math.min(MAX_ROWS, rows + 1)
  if (nextRows === rows) return { pads, rows }
  const next = [...pads]
  for (let c = 0; c < cols; c++) next.push(emptyPad())
  return { pads: next, rows: nextRows }
}

export function addCol(pads: PadSlot[], rows: number, cols: number): { pads: PadSlot[]; cols: number } {
  const nextCols = Math.min(MAX_COLS, cols + 1)
  if (nextCols === cols) return { pads, cols }
  const next: PadSlot[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      next.push(pads[r * cols + c] ?? emptyPad())
    }
    next.push(emptyPad())
  }
  return { pads: next, cols: nextCols }
}

/** Remove the last row. Returns removed pads so callers can clean up files. */
export function removeRow(
  pads: PadSlot[],
  rows: number,
  cols: number,
): { pads: PadSlot[]; rows: number; removed: PadSlot[] } {
  if (rows <= 1) return { pads, rows, removed: [] }
  const keep = rows * cols - cols
  return {
    pads: pads.slice(0, keep),
    rows: rows - 1,
    removed: pads.slice(keep),
  }
}

/** Remove the last column. Returns removed pads so callers can clean up files. */
export function removeCol(
  pads: PadSlot[],
  rows: number,
  cols: number,
): { pads: PadSlot[]; cols: number; removed: PadSlot[] } {
  if (cols <= 1) return { pads, cols, removed: [] }
  const next: PadSlot[] = []
  const removed: PadSlot[] = []
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const pad = pads[r * cols + c] ?? emptyPad()
      if (c === cols - 1) removed.push(pad)
      else next.push(pad)
    }
  }
  return { pads: next, cols: cols - 1, removed }
}

function clampPadVolume(value: unknown): number {
  if (typeof value !== 'number' || Number.isNaN(value)) return 1
  return Math.min(2, Math.max(0, value))
}

function migrateClip(clip: SoundClip | null | undefined): SoundClip | null {
  if (!clip) return null
  return { ...clip, volume: clampPadVolume(clip.volume) }
}

function migratePads(rawPads: unknown, rows: number, cols: number): PadSlot[] {
  const source = Array.isArray(rawPads) ? (rawPads as PadSlot[]) : []
  const pads: PadSlot[] = []
  for (let i = 0; i < rows * cols; i++) {
    const existing = source[i]
    pads.push({
      id: existing?.id || createId(),
      hotkey: normalizeHotkey(existing?.hotkey ?? null),
      clip: migrateClip(existing?.clip ?? null),
      color: isPastelColor(existing?.color) ? existing.color : null,
    })
  }
  return pads
}

function sceneFromLegacyFlat(data: Record<string, unknown>, locale: Locale, masterVolume: number): SoundboardState {
  const rows =
    typeof data.rows === 'number' ? Math.min(MAX_ROWS, Math.max(1, data.rows)) : 3
  const cols =
    typeof data.cols === 'number' ? Math.min(MAX_COLS, Math.max(1, data.cols)) : 3

  let pads: PadSlot[]
  if (Array.isArray(data.pads) && typeof data.rows === 'number') {
    pads = migratePads(data.pads, rows, cols)
  } else if (Array.isArray(data.pads)) {
    const byKey = new Map<string, PadSlot>()
    for (const pad of data.pads as PadSlot[]) {
      const key = normalizeHotkey(pad?.hotkey)
      if (key) byKey.set(key, pad)
    }
    pads = DEFAULT_3X3_HOTKEYS.map((hotkey) => {
      const existing = byKey.get(hotkey)
      return {
        id: existing?.id || createId(),
        hotkey,
        clip: migrateClip(existing?.clip ?? null),
        color: isPastelColor(existing?.color) ? existing.color : null,
      }
    })
  } else if (Array.isArray(data.clips)) {
    pads = createDefaultPads()
    for (const clip of data.clips as Array<SoundClip & { hotkey?: string | null }>) {
      const key = normalizeHotkey(clip.hotkey)
      if (!key) continue
      const slot = pads.find((p) => p.hotkey === key)
      if (slot && !slot.clip) {
        slot.clip = {
          id: clip.id || createId(),
          name: clip.name,
          filePath: clip.filePath,
          fileUrl: clip.fileUrl,
          source: clip.source,
          sourceUrl: clip.sourceUrl,
          volume: clampPadVolume(clip.volume),
        }
      }
    }
  } else {
    pads = createDefaultPads()
  }

  const scene: Scene = {
    id: createId(),
    name: 'Scene 1',
    rows: Array.isArray(data.pads) && typeof data.rows !== 'number' ? 3 : rows,
    cols: Array.isArray(data.pads) && typeof data.cols !== 'number' ? 3 : cols,
    pads,
  }

  return {
    version: BOARD_VERSION,
    masterVolume,
    ambienceVolume: 0.7,
    locale,
    activeSceneId: scene.id,
    scenes: [scene],
    sceneCycleCombo: null,
    ambience: [],
    sceneWidgetVisible: true,
    sceneWidgetExtended: true,
    sceneWidgetPosition: null,
    sceneWidgetZoom: DEFAULT_WIDGET_ZOOM,
    windowSize: null,
    outputDeviceId: null,
    discordFunnelEnabled: false,
    discordFunnelDeviceId: null,
    discordFunnelVolume: 1,
  }
}

export function normalizeBoard(raw: unknown): SoundboardState {
  const base = emptyBoard()
  if (!raw || typeof raw !== 'object') return base
  const data = raw as Record<string, unknown>

  const masterVolume =
    typeof data.masterVolume === 'number' ? Math.min(1, Math.max(0, data.masterVolume)) : base.masterVolume
  const ambienceVolume =
    typeof data.ambienceVolume === 'number'
      ? Math.min(1, Math.max(0, data.ambienceVolume))
      : base.ambienceVolume
  const locale: Locale = isLocale(data.locale) ? data.locale : 'en'
  const rawVersion = typeof data.version === 'number' ? data.version : 0
  // v6+: scene widget on by default (including upgrade from older boards)
  let sceneWidgetVisible =
    typeof data.sceneWidgetVisible === 'boolean' ? data.sceneWidgetVisible : true
  if (rawVersion < 6) sceneWidgetVisible = true

  if (Array.isArray(data.scenes) && data.scenes.length > 0) {
    const rawScenes = data.scenes as Array<Scene & { switchCombo?: string | null }>
    const scenes: Scene[] = rawScenes.slice(0, MAX_SCENES).map((s, index) => {
      const rows = Math.min(MAX_ROWS, Math.max(1, s.rows || 3))
      const cols = Math.min(MAX_COLS, Math.max(1, s.cols || 3))
      return {
        id: s.id || createId(),
        name: s.name || `Scene ${index + 1}`,
        rows,
        cols,
        color: isPastelColor(s.color) ? s.color : null,
        pads: migratePads(s.pads, rows, cols),
      }
    })
    const activeSceneId =
      typeof data.activeSceneId === 'string' && scenes.some((s) => s.id === data.activeSceneId)
        ? data.activeSceneId
        : scenes[0].id

    // Prefer board-level cycle combo; fall back to first legacy per-scene switchCombo
    const legacyCombo = rawScenes.map((s) => s.switchCombo).find((c) => typeof c === 'string' && c)
    const sceneCycleCombo =
      typeof data.sceneCycleCombo === 'string'
        ? data.sceneCycleCombo
        : legacyCombo ?? null

    const ambience: AmbienceTrack[] = Array.isArray(data.ambience)
      ? (data.ambience as AmbienceTrack[]).map((track) => ({
          id: track.id || createId(),
          name: track.name || 'Ambience',
          filePath: track.filePath,
          fileUrl: track.fileUrl,
          source: track.source || 'local',
          sourceUrl: track.sourceUrl,
          volume: typeof track.volume === 'number' ? track.volume : 1,
        }))
      : []

    return {
      version: BOARD_VERSION,
      masterVolume,
      ambienceVolume,
      locale,
      activeSceneId,
      scenes,
      sceneCycleCombo,
      ambience,
      sceneWidgetVisible,
      // Extended pads are always on; option removed.
      sceneWidgetExtended: true,
      sceneWidgetPosition: migrateWidgetPosition(data.sceneWidgetPosition),
      sceneWidgetZoom: migrateWidgetZoom(data.sceneWidgetZoom),
      windowSize: migrateWindowSize(data.windowSize),
      outputDeviceId:
        typeof data.outputDeviceId === 'string' && data.outputDeviceId
          ? data.outputDeviceId
          : null,
      discordFunnelEnabled: Boolean(data.discordFunnelEnabled),
      discordFunnelDeviceId:
        typeof data.discordFunnelDeviceId === 'string' && data.discordFunnelDeviceId
          ? data.discordFunnelDeviceId
          : null,
      discordFunnelVolume:
        typeof data.discordFunnelVolume === 'number'
          ? Math.min(1, Math.max(0, data.discordFunnelVolume))
          : 1,
      activeProfileId:
        typeof data.activeProfileId === 'string' ? data.activeProfileId : null,
      activeProfileName:
        typeof data.activeProfileName === 'string' ? data.activeProfileName : null,
    }
  }

  return sceneFromLegacyFlat(data, locale, masterVolume)
}

/** Content worth offering to save as a named profile (clips, ambience, or extra scenes). */
export function boardHasSavableContent(board: SoundboardState): boolean {
  if (board.ambience.length > 0) return true
  if (board.scenes.length > 1) return true
  return board.scenes.some((scene) => scene.pads.some((pad) => Boolean(pad.clip)))
}

/**
 * Fingerprint of profile-relevant board state.
 * Omits window size / widget position so resize/drag alone does not dirty the profile.
 */
export function profileFingerprint(board: SoundboardState): string {
  return JSON.stringify({
    masterVolume: board.masterVolume,
    ambienceVolume: board.ambienceVolume,
    locale: board.locale,
    activeSceneId: board.activeSceneId,
    scenes: board.scenes,
    sceneCycleCombo: board.sceneCycleCombo,
    ambience: board.ambience,
    sceneWidgetVisible: board.sceneWidgetVisible,
    sceneWidgetExtended: board.sceneWidgetExtended,
    sceneWidgetZoom: board.sceneWidgetZoom,
    outputDeviceId: board.outputDeviceId ?? null,
    discordFunnelEnabled: Boolean(board.discordFunnelEnabled),
    discordFunnelDeviceId: board.discordFunnelDeviceId ?? null,
    discordFunnelVolume:
      typeof board.discordFunnelVolume === 'number' ? board.discordFunnelVolume : 1,
  })
}
