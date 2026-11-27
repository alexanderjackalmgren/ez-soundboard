import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locale } from '../i18n/locales'
import { playClip, preloadClip, stopAll, unloadClip } from '../lib/audioEngine'
import { createId } from '../lib/id'
import {
  NUMPAD_3X3,
  type ImportedClipPayload,
  type NumpadKey,
  type PadSlot,
  type SoundClip,
  type SoundboardState,
} from '../types/soundboard'

const BOARD_VERSION = 2

function createEmptyPads(): PadSlot[] {
  return NUMPAD_3X3.map((hotkey) => ({ hotkey, clip: null }))
}

function emptyBoard(): SoundboardState {
  return {
    version: BOARD_VERSION,
    masterVolume: 0.85,
    locale: 'en',
    gridLayout: '3x3',
    pads: createEmptyPads(),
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

/** Migrate v1 `{ clips: [...] }` boards into fixed 3×3 pads. */
function normalizeBoard(raw: unknown): SoundboardState {
  const base = emptyBoard()
  if (!raw || typeof raw !== 'object') return base
  const data = raw as Record<string, unknown>

  const masterVolume =
    typeof data.masterVolume === 'number' ? Math.min(1, Math.max(0, data.masterVolume)) : base.masterVolume
  const locale: Locale = data.locale === 'sv' ? 'sv' : 'en'

  if (Array.isArray(data.pads)) {
    const byKey = new Map<string, PadSlot>()
    for (const pad of data.pads as PadSlot[]) {
      if (pad?.hotkey) byKey.set(pad.hotkey, pad)
    }
    return {
      version: BOARD_VERSION,
      masterVolume,
      locale,
      gridLayout: '3x3',
      pads: NUMPAD_3X3.map((hotkey) => {
        const existing = byKey.get(hotkey)
        return existing ? { hotkey, clip: existing.clip ?? null } : { hotkey, clip: null }
      }),
    }
  }

  // Legacy v1: free-form clips with hotkeys
  if (Array.isArray(data.clips)) {
    const pads = createEmptyPads()
    for (const clip of data.clips as Array<SoundClip & { hotkey?: string | null }>) {
      const key = clip.hotkey
      if (!key || !(NUMPAD_3X3 as readonly string[]).includes(key)) continue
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
    return { version: BOARD_VERSION, masterVolume, locale, gridLayout: '3x3', pads }
  }

  return { ...base, masterVolume, locale }
}

export function useSoundboard() {
  const [board, setBoard] = useState<SoundboardState>(emptyBoard)
  const [ready, setReady] = useState(false)
  const [appVersion, setAppVersion] = useState('0.0.1')
  const [error, setError] = useState<string | null>(null)
  const [flashKey, setFlashKey] = useState<string | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [optionsOpen, setOptionsOpen] = useState(false)
  /** Peak meter level 0–1 shown next to master */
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
    (hotkey: NumpadKey) => {
      const pad = boardRef.current.pads.find((p) => p.hotkey === hotkey)
      if (!pad?.clip) return
      const level = playClip(pad.clip.fileUrl, pad.clip.volume, boardRef.current.masterVolume)
      pulseMeter(level)
      setFlashKey(hotkey)
      window.setTimeout(() => setFlashKey((k) => (k === hotkey ? null : k)), 120)
    },
    [pulseMeter],
  )

  const triggerByHotkey = useCallback(
    (key: string) => {
      if (!(NUMPAD_3X3 as readonly string[]).includes(key)) return
      if (editMode) return
      triggerPad(key as NumpadKey)
    },
    [editMode, triggerPad],
  )

  const assignToPad = useCallback(
    async (hotkey: NumpadKey) => {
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
            if (pad.hotkey !== hotkey) return pad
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
    async (hotkey: NumpadKey) => {
      const pad = boardRef.current.pads.find((p) => p.hotkey === hotkey)
      if (!pad?.clip) return
      const filePath = pad.clip.filePath
      unloadClip(pad.clip.fileUrl)
      updateBoard((prev) => ({
        ...prev,
        pads: prev.pads.map((p) => (p.hotkey === hotkey ? { ...p, clip: null } : p)),
      }))
      if (window.ezApi) {
        try {
          await window.ezApi.deleteClipFile(filePath)
        } catch {
          // ignore cleanup failures
        }
      }
    },
    [updateBoard],
  )

  const setPadVolume = useCallback(
    (hotkey: NumpadKey, volume: number) => {
      updateBoard((prev) => ({
        ...prev,
        pads: prev.pads.map((p) =>
          p.hotkey === hotkey && p.clip ? { ...p, clip: { ...p.clip, volume } } : p,
        ),
      }))
    },
    [updateBoard],
  )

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
    flashKey,
    editMode,
    optionsOpen,
    meterLevel,
    setError,
    setEditMode,
    setOptionsOpen,
    triggerPad,
    triggerByHotkey,
    assignToPad,
    clearPad,
    setPadVolume,
    setMasterVolume,
    setLocale,
    stopAll,
  }
}
