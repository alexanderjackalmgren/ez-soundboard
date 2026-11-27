import { useCallback, useEffect, useRef, useState } from 'react'
import { playClip, preloadClip, stopAll, unloadClip } from '../lib/audioEngine'
import { createId } from '../lib/id'
import type { ImportedClipPayload, SoundClip, SoundboardState } from '../types/soundboard'

const BOARD_VERSION = 1
const DEFAULT_HOTKEYS = ['7', '8', '9', '4', '5', '6', '1', '2', '3', '0'] as const

function emptyBoard(): SoundboardState {
  return { version: BOARD_VERSION, masterVolume: 1, clips: [] }
}

function nextDefaultHotkey(clips: SoundClip[]): string | null {
  const used = new Set(clips.map((c) => c.hotkey).filter(Boolean))
  for (const key of DEFAULT_HOTKEYS) {
    if (!used.has(key)) return key
  }
  return null
}

function toClip(payload: ImportedClipPayload, existing: SoundClip[]): SoundClip {
  return {
    id: createId(),
    name: payload.name,
    filePath: payload.filePath,
    fileUrl: payload.fileUrl,
    source: payload.source,
    sourceUrl: payload.sourceUrl,
    volume: 1,
    hotkey: nextDefaultHotkey(existing),
  }
}

export function useSoundboard() {
  const [board, setBoard] = useState<SoundboardState>(emptyBoard)
  const [ready, setReady] = useState(false)
  const [appVersion, setAppVersion] = useState('0.0.1')
  const [error, setError] = useState<string | null>(null)
  const [flashId, setFlashId] = useState<string | null>(null)
  const saveTimer = useRef<number | null>(null)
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
          if (saved?.clips) {
            setBoard({
              version: saved.version ?? BOARD_VERSION,
              masterVolume: saved.masterVolume ?? 1,
              clips: saved.clips,
            })
            saved.clips.forEach((c) => preloadClip(c.fileUrl))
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

  const triggerClip = useCallback((clip: SoundClip) => {
    playClip(clip.fileUrl, clip.volume, boardRef.current.masterVolume)
    setFlashId(clip.id)
    window.setTimeout(() => setFlashId((id) => (id === clip.id ? null : id)), 120)
  }, [])

  const triggerByHotkey = useCallback(
    (key: string) => {
      const clip = boardRef.current.clips.find((c) => c.hotkey === key)
      if (clip) triggerClip(clip)
    },
    [triggerClip],
  )

  const addLocalFiles = useCallback(async () => {
    if (!window.ezApi) {
      setError('File import requires the desktop app')
      return
    }
    try {
      const files = await window.ezApi.pickLocalFiles()
      if (!files.length) return
      updateBoard((prev) => {
        const clips = [...prev.clips]
        for (const file of files) {
          const clip = toClip(file, clips)
          clips.push(clip)
          preloadClip(clip.fileUrl)
        }
        return { ...prev, clips }
      })
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add files')
    }
  }, [updateBoard])

  const addFromUrl = useCallback(
    async (url: string) => {
      if (!window.ezApi) {
        setError('URL download requires the desktop app')
        return
      }
      try {
        const file = await window.ezApi.downloadFromUrl(url.trim())
        updateBoard((prev) => {
          const clip = toClip(file, prev.clips)
          preloadClip(clip.fileUrl)
          return { ...prev, clips: [...prev.clips, clip] }
        })
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to download audio')
      }
    },
    [updateBoard],
  )

  const removeClip = useCallback(
    async (id: string) => {
      const clip = boardRef.current.clips.find((c) => c.id === id)
      if (!clip) return
      unloadClip(clip.fileUrl)
      updateBoard((prev) => ({ ...prev, clips: prev.clips.filter((c) => c.id !== id) }))
      if (window.ezApi) {
        try {
          await window.ezApi.deleteClipFile(clip.filePath)
        } catch {
          // Board update still succeeds even if file cleanup fails
        }
      }
    },
    [updateBoard],
  )

  const setClipVolume = useCallback(
    (id: string, volume: number) => {
      updateBoard((prev) => ({
        ...prev,
        clips: prev.clips.map((c) => (c.id === id ? { ...c, volume } : c)),
      }))
    },
    [updateBoard],
  )

  const setClipName = useCallback(
    (id: string, name: string) => {
      updateBoard((prev) => ({
        ...prev,
        clips: prev.clips.map((c) => (c.id === id ? { ...c, name } : c)),
      }))
    },
    [updateBoard],
  )

  const setClipHotkey = useCallback(
    (id: string, hotkey: string | null) => {
      updateBoard((prev) => ({
        ...prev,
        clips: prev.clips.map((c) => {
          if (c.id === id) return { ...c, hotkey }
          if (hotkey && c.hotkey === hotkey) return { ...c, hotkey: null }
          return c
        }),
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

  return {
    board,
    ready,
    appVersion,
    error,
    flashId,
    setError,
    triggerClip,
    triggerByHotkey,
    addLocalFiles,
    addFromUrl,
    removeClip,
    setClipVolume,
    setClipName,
    setClipHotkey,
    setMasterVolume,
    stopAll,
  }
}
