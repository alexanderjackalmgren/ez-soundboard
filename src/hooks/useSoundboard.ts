import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locale } from '../i18n/locales'
import { playClip, preloadClip, stopAll, unloadClip } from '../lib/audioEngine'
import { DEFAULT_3X3_HOTKEYS, normalizeHotkey } from '../lib/hotkeys'
import { createId } from '../lib/id'
import {
  MAX_COLS,
  MAX_ROWS,
  type ImportedClipPayload,
  type PadSlot,
  type SoundClip,
  type SoundboardState,
} from '../types/soundboard'

const BOARD_VERSION = 3

function emptyPad(hotkey: string | null = null): PadSlot {
  return { id: createId(), hotkey, clip: null }
}

function createDefaultPads(): PadSlot[] {
  return DEFAULT_3X3_HOTKEYS.map((hotkey) => emptyPad(hotkey))
}

function emptyBoard(): SoundboardState {
  return {
    version: BOARD_VERSION,
    masterVolume: 0.85,
    locale: 'en',
    rows: 3,
    cols: 3,
    pads: createDefaultPads(),
  }
}

function toClip(payload: ImportedClipPayload, volume = 1): SoundClip {
  return {
    id: createId(),
    name: payload.name,
    filePath: payload.filePath,
    fileUrl: payload.fileUrl,
    source: payload.source,
    sourceUrl: payload.sourceUrl,
    volume,
  }
}

function addRow(pads: PadSlot[], rows: number, cols: number): { pads: PadSlot[]; rows: number } {
  const nextRows = Math.min(MAX_ROWS, rows + 1)
  if (nextRows === rows) return { pads, rows }
  const next = [...pads]
  for (let c = 0; c < cols; c++) next.push(emptyPad())
  return { pads: next, rows: nextRows }
}

function addCol(pads: PadSlot[], rows: number, cols: number): { pads: PadSlot[]; cols: number } {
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

/** Migrate older board shapes into rows×cols pads with stable ids. */
function normalizeBoard(raw: unknown): SoundboardState {
  const base = emptyBoard()
  if (!raw || typeof raw !== 'object') return base
  const data = raw as Record<string, unknown>

  const masterVolume =
    typeof data.masterVolume === 'number' ? Math.min(1, Math.max(0, data.masterVolume)) : base.masterVolume
  const locale: Locale = data.locale === 'sv' ? 'sv' : 'en'

  if (Array.isArray(data.pads) && typeof data.rows === 'number' && typeof data.cols === 'number') {
    const rows = Math.min(MAX_ROWS, Math.max(1, data.rows))
    const cols = Math.min(MAX_COLS, Math.max(1, data.cols))
    const source = data.pads as PadSlot[]
    const pads: PadSlot[] = []
    for (let i = 0; i < rows * cols; i++) {
      const existing = source[i]
      pads.push({
        id: existing?.id || createId(),
        hotkey: normalizeHotkey(existing?.hotkey ?? null),
        clip: existing?.clip ?? null,
      })
    }
    return { version: BOARD_VERSION, masterVolume, locale, rows, cols, pads }
  }

  // v2 fixed 3×3 keyed by short hotkey
  if (Array.isArray(data.pads)) {
    const byKey = new Map<string, PadSlot>()
    for (const pad of data.pads as PadSlot[]) {
      const key = normalizeHotkey(pad?.hotkey)
      if (key) byKey.set(key, pad)
    }
    const pads = DEFAULT_3X3_HOTKEYS.map((hotkey) => {
      const existing = byKey.get(hotkey)
      return {
        id: existing?.id || createId(),
        hotkey,
        clip: existing?.clip ?? null,
      }
    })
    return { version: BOARD_VERSION, masterVolume, locale, rows: 3, cols: 3, pads }
  }

  // v1 free-form clips
  if (Array.isArray(data.clips)) {
    const pads = createDefaultPads()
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
          volume: typeof clip.volume === 'number' ? clip.volume : 1,
        }
      }
    }
    return { version: BOARD_VERSION, masterVolume, locale, rows: 3, cols: 3, pads }
  }

  return { ...base, masterVolume, locale }
}

export function useSoundboard() {
  const [board, setBoard] = useState<SoundboardState>(emptyBoard)
  const [ready, setReady] = useState(false)
  const [appVersion, setAppVersion] = useState('0.0.1')
  const [error, setError] = useState<string | null>(null)
  const [flashId, setFlashId] = useState<string | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [bindingPadId, setBindingPadId] = useState<string | null>(null)
  const [meterLevel, setMeterLevel] = useState(0)
  const saveTimer = useRef<number | null>(null)
  const meterTimer = useRef<number | null>(null)
  const boardRef = useRef(board)
  boardRef.current = board

  useEffect(() => {
    let cancelled = false
    async function boot() {
      try {
        if (window.ezApi) {
          const [version, saved] = await Promise.all([
            window.ezApi.getVersion(),
            window.ezApi.loadBoard(),
          ])
          if (cancelled) return
          setAppVersion(version)
          if (saved) {
            const next = normalizeBoard(saved)
            setBoard(next)
            next.pads.forEach((p) => {
              if (p.clip) preloadClip(p.clip.fileUrl)
            })
          }
        }
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load board')
      } finally {
        if (!cancelled) setReady(true)
      }
    }
    void boot()
    return () => {
      cancelled = true
    }
  }, [])

  const persist = useCallback((next: SoundboardState) => {
    if (!window.ezApi) return
    if (saveTimer.current) window.clearTimeout(saveTimer.current)
    saveTimer.current = window.setTimeout(() => {
      void window.ezApi?.saveBoard(next)
    }, 250)
  }, [])

  const updateBoard = useCallback(
    (updater: (prev: SoundboardState) => SoundboardState) => {
      setBoard((prev) => {
        const next = updater(prev)
        persist(next)
        return next
      })
    },
    [persist],
  )

  const pulseMeter = useCallback((level: number) => {
    setMeterLevel(level)
    if (meterTimer.current) window.clearTimeout(meterTimer.current)
    meterTimer.current = window.setTimeout(() => setMeterLevel(0), 700)
  }, [])

  const triggerPad = useCallback(
    (padId: string) => {
      const pad = boardRef.current.pads.find((p) => p.id === padId)
      if (!pad?.clip) return
      const level = playClip(pad.clip.fileUrl, pad.clip.volume, boardRef.current.masterVolume)
      pulseMeter(level)
      setFlashId(padId)
      window.setTimeout(() => setFlashId((id) => (id === padId ? null : id)), 120)
    },
    [pulseMeter],
  )

  const triggerByHotkey = useCallback(
    (code: string): boolean => {
      if (editMode || bindingPadId) return false
      const pad = boardRef.current.pads.find((p) => p.hotkey === code)
      if (!pad) return false
      triggerPad(pad.id)
      return true
    },
    [editMode, bindingPadId, triggerPad],
  )

  const assignToPad = useCallback(
    async (padId: string) => {
      if (!window.ezApi) {
        setError('needsDesktop')
        return
      }
      try {
        const files = await window.ezApi.pickLocalFiles()
        if (!files.length) return
        const file = files[0]
        updateBoard((prev) => {
          const pads = prev.pads.map((pad) => {
            if (pad.id !== padId) return pad
            if (pad.clip) unloadClip(pad.clip.fileUrl)
            const clip = toClip(file, pad.clip?.volume ?? 1)
            preloadClip(clip.fileUrl)
            return { ...pad, clip }
          })
          return { ...prev, pads }
        })
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to add files')
      }
    },
    [updateBoard],
  )

  const clearPad = useCallback(
    async (padId: string) => {
      const pad = boardRef.current.pads.find((p) => p.id === padId)
      if (!pad?.clip) return
      const filePath = pad.clip.filePath
      unloadClip(pad.clip.fileUrl)
      updateBoard((prev) => ({
        ...prev,
        pads: prev.pads.map((p) => (p.id === padId ? { ...p, clip: null } : p)),
      }))
      if (window.ezApi) {
        try {
          await window.ezApi.deleteClipFile(filePath)
        } catch {
          // ignore
        }
      }
    },
    [updateBoard],
  )

  const setPadVolume = useCallback(
    (padId: string, volume: number) => {
      updateBoard((prev) => ({
        ...prev,
        pads: prev.pads.map((p) =>
          p.id === padId && p.clip ? { ...p, clip: { ...p.clip, volume } } : p,
        ),
      }))
    },
    [updateBoard],
  )

  const setPadHotkey = useCallback(
    (padId: string, hotkey: string | null) => {
      updateBoard((prev) => ({
        ...prev,
        pads: prev.pads.map((p) => {
          if (p.id === padId) return { ...p, hotkey }
          if (hotkey && p.hotkey === hotkey) return { ...p, hotkey: null }
          return p
        }),
      }))
      setBindingPadId(null)
    },
    [updateBoard],
  )

  const startBind = useCallback((padId: string) => {
    setBindingPadId(padId)
  }, [])

  const cancelBind = useCallback(() => {
    setBindingPadId(null)
  }, [])

  const addGridRow = useCallback(() => {
    updateBoard((prev) => {
      const result = addRow(prev.pads, prev.rows, prev.cols)
      return { ...prev, ...result }
    })
  }, [updateBoard])

  const addGridCol = useCallback(() => {
    updateBoard((prev) => {
      const result = addCol(prev.pads, prev.rows, prev.cols)
      return { ...prev, ...result }
    })
  }, [updateBoard])

  const setMasterVolume = useCallback(
    (masterVolume: number) => {
      updateBoard((prev) => ({ ...prev, masterVolume }))
    },
    [updateBoard],
  )

  const setLocale = useCallback(
    (locale: Locale) => {
      updateBoard((prev) => ({ ...prev, locale }))
    },
    [updateBoard],
  )

  return {
    board,
    ready,
    appVersion,
    error,
    flashId,
    editMode,
    optionsOpen,
    bindingPadId,
    meterLevel,
    setError,
    setEditMode,
    setOptionsOpen,
    triggerPad,
    triggerByHotkey,
    assignToPad,
    clearPad,
    setPadVolume,
    setPadHotkey,
    startBind,
    cancelBind,
    addGridRow,
    addGridCol,
    setMasterVolume,
    setLocale,
    stopAll,
  }
}
