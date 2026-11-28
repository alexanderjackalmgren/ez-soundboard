import { useCallback, useEffect, useRef, useState } from 'react'
import type { Locale } from '../i18n/locales'
import { messages } from '../i18n/locales'
import {
  hasAmbiencePlayer,
  isAmbiencePaused,
  isAmbiencePlaying,
  pauseAmbienceLoop,
  playAmbienceLoop,
  playClip,
  preloadClip,
  resumeAmbienceLoop,
  setAmbienceLoopVolume,
  setOutputDevice,
  stopAll,
  stopAllAmbience,
  stopAllSfx,
  stopAmbienceLoop,
  unloadClip,
} from '../lib/audioEngine'
import { configureDiscordFunnel } from '../lib/discordFunnel'
import {
  addCol,
  addRow,
  boardHasSavableContent,
  createScene,
  emptyBoard,
  getActiveScene,
  mapActiveScene,
  normalizeBoard,
  profileFingerprint,
  removeCol,
  removeRow,
} from '../lib/board'
import { normalizeHotkey } from '../lib/hotkeys'
import { createId } from '../lib/id'
import { uniqueRandomPastels } from '../lib/pastels'
import type { ImportClipResult } from '../components/ImportClipDialog'
import {
  MAX_SCENES,
  type ImportedClipPayload,
  type MediaLibraryItem,
  type MediaPathInfo,
  type MediaPathMove,
  type MediaTreeNode,
  type PadSlot,
  type PickedSource,
  type ProfileInfo,
  type QuitPromptState,
  type SoundboardState,
} from '../types/soundboard'

function applyMediaPathMoves(board: SoundboardState, moves: MediaPathMove[]): SoundboardState {
  if (!moves.length) return board
  const map = new Map(moves.map((m) => [m.fromPath, m]))
  return {
    ...board,
    scenes: board.scenes.map((scene) => ({
      ...scene,
      pads: scene.pads.map((pad) => {
        if (!pad.clip) return pad
        const hit = map.get(pad.clip.filePath)
        if (!hit) return pad
        return {
          ...pad,
          clip: { ...pad.clip, filePath: hit.toPath, fileUrl: hit.fileUrl },
        }
      }),
    })),
    ambience: board.ambience.map((track) => {
      const hit = map.get(track.filePath)
      if (!hit) return track
      return { ...track, filePath: hit.toPath, fileUrl: hit.fileUrl }
    }),
  }
}

function clearMediaPaths(board: SoundboardState, removedPaths: string[]): SoundboardState {
  if (!removedPaths.length) return board
  const removed = new Set(removedPaths)
  return {
    ...board,
    scenes: board.scenes.map((scene) => ({
      ...scene,
      pads: scene.pads.map((pad) => {
        if (!pad.clip || !removed.has(pad.clip.filePath)) return pad
        unloadClip(pad.clip.fileUrl)
        return { ...pad, clip: null }
      }),
    })),
    ambience: board.ambience.filter((track) => {
      if (!removed.has(track.filePath)) return true
      unloadClip(track.fileUrl)
      void stopAmbienceLoop(track.id, 0)
      return false
    }),
  }
}

function quitLabelsFor(
  locale: Locale,
  hasActiveProfile: boolean,
  profileName: string | null,
): QuitPromptState['labels'] {
  const t = messages[locale] ?? messages.en
  const name = (profileName && profileName.trim()) || t.profileNamePlaceholder
  return {
    title: t.quitSaveTitle,
    message: hasActiveProfile
      ? t.quitSaveMessageUpdate.replace('{name}', name)
      : t.quitSaveMessageNew,
    detail: hasActiveProfile ? t.quitSaveDetailUpdate : t.quitSaveDetailNew,
    update: t.quitSaveUpdate,
    saveAs: t.quitSaveAs,
    dontSave: t.quitDontSave,
    cancel: t.cancel,
    saveAsPrompt: t.quitSaveAsPrompt,
    defaultName: t.profileNamePlaceholder,
  }
}

function toClip(payload: ImportedClipPayload, volume = 1) {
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

export function useSoundboard() {
  const [board, setBoard] = useState<SoundboardState>(emptyBoard)
  const [ready, setReady] = useState(false)
  const [appVersion, setAppVersion] = useState('0.0.1')
  const [error, setError] = useState<string | null>(null)
  const [flashId, setFlashId] = useState<string | null>(null)
  const [editMode, setEditMode] = useState(false)
  const [optionsOpen, setOptionsOpen] = useState(false)
  const [bindingPadId, setBindingPadId] = useState<string | null>(null)
  const [bindingSceneCycle, setBindingSceneCycle] = useState(false)
  const [meterLevel, setMeterLevel] = useState(0)
  const [playingAmbience, setPlayingAmbience] = useState<Record<string, boolean>>({})
  const [importPrompt, setImportPrompt] = useState<PickedSource | null>(null)
  const [profiles, setProfiles] = useState<ProfileInfo[]>([])
  const [mediaInfo, setMediaInfo] = useState<MediaPathInfo | null>(null)
  const [mediaFiles, setMediaFiles] = useState<MediaLibraryItem[]>([])
  const [mediaTree, setMediaTree] = useState<MediaTreeNode[]>([])
  const [mediaFilesLoading, setMediaFilesLoading] = useState(false)
  const [profileNamePrompt, setProfileNamePrompt] = useState<{
    title: string
    defaultName: string
  } | null>(null)
  const saveTimer = useRef<number | null>(null)
  const meterTimer = useRef<number | null>(null)
  const importDefer = useRef<((value: ImportClipResult | null) => void) | null>(null)
  const profileNameResolver = useRef<((name: string | null) => void) | null>(null)
  const boardRef = useRef(board)
  boardRef.current = board
  /** Fingerprint after last profile save/load (or boot with active profile). */
  const lastProfileFingerprintRef = useRef<string | null>(null)

  const refreshProfiles = useCallback(async () => {
    if (!window.ezApi?.listProfiles) return
    try {
      setProfiles(await window.ezApi.listProfiles())
    } catch {
      setProfiles([])
    }
  }, [])

  const refreshMediaInfo = useCallback(async () => {
    if (!window.ezApi?.getMediaPath) return
    try {
      setMediaInfo(await window.ezApi.getMediaPath())
    } catch {
      setMediaInfo(null)
    }
  }, [])

  const refreshMediaFiles = useCallback(async () => {
    if (!window.ezApi?.listMediaTree && !window.ezApi?.listMediaFiles) {
      setMediaFiles([])
      setMediaTree([])
      return
    }
    setMediaFilesLoading(true)
    try {
      if (window.ezApi.listMediaTree) {
        const tree = await window.ezApi.listMediaTree()
        setMediaTree(tree)
        if (window.ezApi.listMediaFiles) {
          setMediaFiles(await window.ezApi.listMediaFiles())
        } else {
          setMediaFiles([])
        }
      } else {
        const files = await window.ezApi.listMediaFiles()
        setMediaFiles(files)
        setMediaTree(
          files.map((file) => ({
            type: 'file' as const,
            name: file.name,
            fileName: file.fileName,
            filePath: file.filePath,
            fileUrl: file.fileUrl,
            relativePath: file.relativePath || file.fileName,
          })),
        )
      }
    } catch {
      setMediaFiles([])
      setMediaTree([])
    } finally {
      setMediaFilesLoading(false)
    }
  }, [])

  const askImportOptions = useCallback((source: PickedSource) => {
    return new Promise<ImportClipResult | null>((resolve) => {
      importDefer.current = resolve
      setImportPrompt(source)
    })
  }, [])

  const resolveImportPrompt = useCallback((value: ImportClipResult | null) => {
    importDefer.current?.(value)
    importDefer.current = null
    setImportPrompt(null)
  }, [])

  const ensureMediaFolderSet = useCallback(async (): Promise<boolean> => {
    if (!window.ezApi?.ensureMediaConfigured) {
      setError('needsDesktop')
      return false
    }
    const configured = await window.ezApi.ensureMediaConfigured()
    if (!configured) return false
    setMediaInfo(configured)
    await refreshProfiles()
    return true
  }, [refreshProfiles])

  const importClipsInteractive = useCallback(async (): Promise<ImportedClipPayload[]> => {
    if (!window.ezApi?.pickSources || !window.ezApi.importClip) {
      setError('needsDesktop')
      return []
    }
    const ready = await ensureMediaFolderSet()
    if (!ready) return []

    const sources = await window.ezApi.pickSources()
    if (!sources.length) return []
    const imported: ImportedClipPayload[] = []
    for (const source of sources) {
      const choice = await askImportOptions(source)
      if (!choice) continue
      const clip = await window.ezApi.importClip({
        sourcePath: source.path,
        name: choice.name,
        move: choice.move,
      })
      imported.push(clip)
    }
    return imported
  }, [askImportOptions, ensureMediaFolderSet])

  const syncWidget = useCallback((next: SoundboardState) => {
    if (!window.ezApi?.updateSceneWidget) return
    const idx = next.scenes.findIndex((s) => s.id === next.activeSceneId)
    const scene = next.scenes[idx] ?? next.scenes[0]
    void window.ezApi.updateSceneWidget({
      visible: next.sceneWidgetVisible,
      extended: true,
      sceneName: scene?.name ?? 'Scene',
      sceneIndex: Math.max(0, idx),
      sceneCount: next.scenes.length,
      sceneNames: next.scenes.map((s) => s.name),
      sceneColors: next.scenes.map((s) => s.color ?? null),
      sceneCycleCombo: next.sceneCycleCombo,
      cols: scene?.cols ?? 3,
      rows: scene?.rows ?? 1,
      pads: (scene?.pads ?? []).map((pad) => ({
        id: pad.id,
        name: pad.clip?.name || 'Empty',
        empty: !pad.clip,
        color: pad.color ?? null,
      })),
      position: next.sceneWidgetPosition,
      zoom: next.sceneWidgetZoom,
    })
  }, [])

  const syncWindowSize = useCallback((next: SoundboardState) => {
    if (!window.ezApi?.setWindowSize) return
    void window.ezApi.setWindowSize(next.windowSize)
  }, [])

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
            lastProfileFingerprintRef.current = next.activeProfileId
              ? profileFingerprint(next)
              : null
            next.scenes.forEach((scene) => {
              scene.pads.forEach((p) => {
                if (p.clip) preloadClip(p.clip.fileUrl)
              })
            })
            next.ambience.forEach((t) => preloadClip(t.fileUrl))
            void setOutputDevice(next.outputDeviceId)
            void configureDiscordFunnel({
              enabled: Boolean(next.discordFunnelEnabled),
              deviceId: next.discordFunnelDeviceId,
              gain: next.discordFunnelVolume ?? 1,
            })
            syncWidget(next)
            syncWindowSize(next)
            if (next.sceneWidgetVisible) {
              void window.ezApi.setSceneWidgetVisible(true)
            }
          } else {
            const next = emptyBoard()
            lastProfileFingerprintRef.current = null
            void setOutputDevice(null)
            void configureDiscordFunnel({ enabled: false, deviceId: null, gain: 1 })
            syncWidget(next)
            syncWindowSize(next)
            if (next.sceneWidgetVisible) {
              void window.ezApi.setSceneWidgetVisible(true)
            }
          }
          void refreshProfiles()
          void refreshMediaInfo()
          void refreshMediaFiles()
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
  }, [syncWidget, syncWindowSize, refreshProfiles, refreshMediaInfo, refreshMediaFiles])

  const persist = useCallback(
    (next: SoundboardState) => {
      syncWidget(next)
      syncWindowSize(next)
      if (!window.ezApi) return
      if (saveTimer.current) window.clearTimeout(saveTimer.current)
      saveTimer.current = window.setTimeout(() => {
        void window.ezApi?.saveBoard(next)
      }, 250)
    },
    [syncWidget, syncWindowSize],
  )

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

  const createMediaFolder = useCallback(
    async (parentRelativePath: string, name: string) => {
      if (!window.ezApi?.createMediaFolder) {
        setError('needsDesktop')
        return
      }
      try {
        await window.ezApi.createMediaFolder({ parentRelativePath, name })
        await refreshMediaFiles()
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to create folder')
      }
    },
    [refreshMediaFiles],
  )

  const deleteMediaEntry = useCallback(
    async (relativePath: string) => {
      if (!window.ezApi?.deleteMediaEntry) {
        setError('needsDesktop')
        return
      }
      try {
        // Release file locks before deleting on disk (Windows EBUSY otherwise)
        stopAllSfx()
        const root = (mediaInfo?.path || '').replace(/\\/g, '/').replace(/\/$/, '').toLowerCase()
        const needle = relativePath.replace(/\\/g, '/').toLowerCase()
        const matches = (filePath: string) => {
          const norm = filePath.replace(/\\/g, '/').toLowerCase()
          if (!root) {
            return norm.endsWith(`/${needle}`) || norm.endsWith(needle)
          }
          const expected = `${root}/${needle}`
          return norm === expected || norm.startsWith(`${expected}/`)
        }

        const prev = boardRef.current
        for (const scene of prev.scenes) {
          for (const pad of scene.pads) {
            if (pad.clip && matches(pad.clip.filePath)) unloadClip(pad.clip.fileUrl)
          }
        }
        for (const track of prev.ambience) {
          if (matches(track.filePath)) {
            unloadClip(track.fileUrl)
            void stopAmbienceLoop(track.id, 0)
          }
        }

        const result = await window.ezApi.deleteMediaEntry({ relativePath })
        updateBoard((board) => clearMediaPaths(board, result.removedPaths || []))
        setPlayingAmbience((playing) => {
          const next = { ...playing }
          for (const id of Object.keys(next)) {
            if (!boardRef.current.ambience.some((t) => t.id === id)) delete next[id]
          }
          return next
        })
        await refreshMediaFiles()
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete')
      }
    },
    [refreshMediaFiles, updateBoard, mediaInfo?.path],
  )

  const moveMediaEntry = useCallback(
    async (fromRelativePath: string, toFolderRelativePath: string) => {
      if (!window.ezApi?.moveMediaEntry) {
        setError('needsDesktop')
        return
      }
      try {
        const result = await window.ezApi.moveMediaEntry({
          fromRelativePath,
          toFolderRelativePath,
        })
        if (result.moves?.length) {
          updateBoard((prev) => {
            for (const move of result.moves) {
              for (const scene of prev.scenes) {
                for (const pad of scene.pads) {
                  if (pad.clip?.filePath === move.fromPath) unloadClip(pad.clip.fileUrl)
                }
              }
              for (const track of prev.ambience) {
                if (track.filePath === move.fromPath) unloadClip(track.fileUrl)
              }
            }
            const next = applyMediaPathMoves(prev, result.moves)
            for (const move of result.moves) preloadClip(move.fileUrl)
            return next
          })
        }
        await refreshMediaFiles()
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to move')
      }
    },
    [refreshMediaFiles, updateBoard],
  )

  const pulseMeter = useCallback((level: number) => {
    setMeterLevel(level)
    if (meterTimer.current) window.clearTimeout(meterTimer.current)
    meterTimer.current = window.setTimeout(() => setMeterLevel(0), 700)
  }, [])

  const activeScene = getActiveScene(board)

  const triggerPad = useCallback(
    (padId: string) => {
      const scene = getActiveScene(boardRef.current)
      const pad = scene.pads.find((p) => p.id === padId)
      if (!pad?.clip) return
      const level = playClip(pad.clip.fileUrl, pad.clip.volume, boardRef.current.masterVolume)
      pulseMeter(level)
      setFlashId(padId)
      void window.ezApi?.flashWidgetPad?.(padId)
      window.setTimeout(() => setFlashId((id) => (id === padId ? null : id)), 120)
    },
    [pulseMeter],
  )

  const setActiveScene = useCallback(
    (sceneId: string) => {
      updateBoard((prev) => {
        if (!prev.scenes.some((s) => s.id === sceneId)) return prev
        return { ...prev, activeSceneId: sceneId }
      })
    },
    [updateBoard],
  )

  const triggerByHotkey = useCallback(
    (combo: string): boolean => {
      if (editMode || bindingPadId || bindingSceneCycle) return false
      const scene = getActiveScene(boardRef.current)
      const pad = scene.pads.find((p) => p.hotkey === combo)
      if (!pad) return false
      triggerPad(pad.id)
      return true
    },
    [editMode, bindingPadId, bindingSceneCycle, triggerPad],
  )

  const handleSceneCombo = useCallback(
    (combo: string): boolean => {
      if (editMode || bindingPadId || bindingSceneCycle) return false
      const board = boardRef.current
      if (!board.sceneCycleCombo || board.sceneCycleCombo !== combo) return false
      if (board.scenes.length < 2) return true
      const idx = board.scenes.findIndex((s) => s.id === board.activeSceneId)
      const next = board.scenes[(idx + 1) % board.scenes.length]
      setActiveScene(next.id)
      return true
    },
    [editMode, bindingPadId, bindingSceneCycle, setActiveScene],
  )

  const assignToPad = useCallback(
    async (padId: string) => {
      try {
        const files = await importClipsInteractive()
        if (!files.length) return
        const file = files[0]
        updateBoard((prev) =>
          mapActiveScene(prev, (scene) => ({
            ...scene,
            pads: scene.pads.map((pad) => {
              if (pad.id !== padId) return pad
              if (pad.clip) unloadClip(pad.clip.fileUrl)
              const clip = toClip(file, pad.clip?.volume ?? 1)
              preloadClip(clip.fileUrl)
              return { ...pad, clip }
            }),
          })),
        )
        void refreshMediaFiles()
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to add files')
      }
    },
    [updateBoard, importClipsInteractive, refreshMediaFiles],
  )

  const assignMediaToPad = useCallback(
    (padId: string, item: MediaLibraryItem) => {
      updateBoard((prev) =>
        mapActiveScene(prev, (scene) => ({
          ...scene,
          pads: scene.pads.map((pad) => {
            if (pad.id !== padId) return pad
            if (pad.clip) unloadClip(pad.clip.fileUrl)
            const clip = toClip(
              {
                name: item.name,
                filePath: item.filePath,
                fileUrl: item.fileUrl,
                source: 'local',
              },
              pad.clip?.volume ?? 1,
            )
            preloadClip(clip.fileUrl)
            return { ...pad, clip }
          }),
        })),
      )
      setError(null)
    },
    [updateBoard],
  )

  const setOutputDeviceId = useCallback(
    (deviceId: string | null) => {
      void setOutputDevice(deviceId)
      updateBoard((prev) => ({ ...prev, outputDeviceId: deviceId }))
    },
    [updateBoard],
  )

  const applyDiscordFunnel = useCallback(
    (patch: {
      discordFunnelEnabled?: boolean
      discordFunnelDeviceId?: string | null
      discordFunnelVolume?: number
    }) => {
      updateBoard((prev) => {
        const next = { ...prev, ...patch }
        void configureDiscordFunnel({
          enabled: Boolean(next.discordFunnelEnabled),
          deviceId: next.discordFunnelDeviceId,
          gain: next.discordFunnelVolume ?? 1,
        })
        return next
      })
    },
    [updateBoard],
  )

  const setDiscordFunnelEnabled = useCallback(
    (enabled: boolean) => applyDiscordFunnel({ discordFunnelEnabled: enabled }),
    [applyDiscordFunnel],
  )

  const setDiscordFunnelDeviceId = useCallback(
    (deviceId: string | null) => applyDiscordFunnel({ discordFunnelDeviceId: deviceId }),
    [applyDiscordFunnel],
  )

  const setDiscordFunnelVolume = useCallback(
    (volume: number) =>
      applyDiscordFunnel({ discordFunnelVolume: Math.min(1, Math.max(0, volume)) }),
    [applyDiscordFunnel],
  )

  const clearPad = useCallback(
    async (padId: string) => {
      const scene = getActiveScene(boardRef.current)
      const pad = scene.pads.find((p) => p.id === padId)
      if (!pad?.clip) return
      const filePath = pad.clip.filePath
      unloadClip(pad.clip.fileUrl)
      updateBoard((prev) =>
        mapActiveScene(prev, (s) => ({
          ...s,
          pads: s.pads.map((p) => (p.id === padId ? { ...p, clip: null } : p)),
        })),
      )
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
      const clamped = Math.min(2, Math.max(0, volume))
      updateBoard((prev) =>
        mapActiveScene(prev, (scene) => ({
          ...scene,
          pads: scene.pads.map((p) =>
            p.id === padId && p.clip ? { ...p, clip: { ...p.clip, volume: clamped } } : p,
          ),
        })),
      )
    },
    [updateBoard],
  )

  const renamePad = useCallback(
    (padId: string, name: string) => {
      const trimmed = name.trim()
      if (!trimmed) return
      updateBoard((prev) =>
        mapActiveScene(prev, (scene) => ({
          ...scene,
          pads: scene.pads.map((p) =>
            p.id === padId && p.clip ? { ...p, clip: { ...p.clip, name: trimmed } } : p,
          ),
        })),
      )
    },
    [updateBoard],
  )

  const setPadHotkey = useCallback(
    (padId: string, hotkey: string | null) => {
      const normalized = normalizeHotkey(hotkey)
      updateBoard((prev) =>
        mapActiveScene(prev, (scene) => ({
          ...scene,
          pads: scene.pads.map((p) => {
            if (p.id === padId) return { ...p, hotkey: normalized }
            if (normalized && p.hotkey === normalized) return { ...p, hotkey: null }
            return p
          }),
        })),
      )
      setBindingPadId(null)
    },
    [updateBoard],
  )

  const setPadColor = useCallback(
    (padId: string, color: string | null) => {
      updateBoard((prev) =>
        mapActiveScene(prev, (scene) => ({
          ...scene,
          pads: scene.pads.map((p) => (p.id === padId ? { ...p, color } : p)),
        })),
      )
    },
    [updateBoard],
  )

  const randomizeActiveScenePadColors = useCallback(() => {
    updateBoard((prev) =>
      mapActiveScene(prev, (scene) => {
        const colors = uniqueRandomPastels(scene.pads.length)
        return {
          ...scene,
          pads: scene.pads.map((pad, index) => ({
            ...pad,
            color: colors[index] ?? pad.color ?? null,
          })),
        }
      }),
    )
  }, [updateBoard])

  const startBind = useCallback((padId: string) => {
    setBindingSceneCycle(false)
    setBindingPadId(padId)
  }, [])

  const startSceneCycleBind = useCallback(() => {
    setBindingPadId(null)
    setBindingSceneCycle(true)
  }, [])

  const cancelBind = useCallback(() => {
    setBindingPadId(null)
    setBindingSceneCycle(false)
  }, [])

  const setSceneCycleCombo = useCallback(
    (sceneCycleCombo: string | null) => {
      updateBoard((prev) => ({ ...prev, sceneCycleCombo }))
      setBindingSceneCycle(false)
    },
    [updateBoard],
  )

  const cleanupRemovedPads = useCallback((removed: PadSlot[]) => {
    for (const pad of removed) {
      if (!pad.clip) continue
      unloadClip(pad.clip.fileUrl)
      if (window.ezApi) {
        void window.ezApi.deleteClipFile(pad.clip.filePath).catch(() => {
          // ignore cleanup failures
        })
      }
    }
  }, [])

  const addGridRow = useCallback(() => {
    updateBoard((prev) =>
      mapActiveScene(prev, (scene) => {
        const result = addRow(scene.pads, scene.rows, scene.cols)
        return { ...scene, ...result }
      }),
    )
  }, [updateBoard])

  const addGridCol = useCallback(() => {
    updateBoard((prev) =>
      mapActiveScene(prev, (scene) => {
        const result = addCol(scene.pads, scene.rows, scene.cols)
        return { ...scene, ...result }
      }),
    )
  }, [updateBoard])

  const removeGridRow = useCallback(() => {
    const scene = getActiveScene(boardRef.current)
    const preview = removeRow(scene.pads, scene.rows, scene.cols)
    if (preview.rows === scene.rows) return
    updateBoard((prev) =>
      mapActiveScene(prev, (s) => {
        const result = removeRow(s.pads, s.rows, s.cols)
        return { ...s, pads: result.pads, rows: result.rows }
      }),
    )
    cleanupRemovedPads(preview.removed)
  }, [updateBoard, cleanupRemovedPads])

  const removeGridCol = useCallback(() => {
    const scene = getActiveScene(boardRef.current)
    const preview = removeCol(scene.pads, scene.rows, scene.cols)
    if (preview.cols === scene.cols) return
    updateBoard((prev) =>
      mapActiveScene(prev, (s) => {
        const result = removeCol(s.pads, s.rows, s.cols)
        return { ...s, pads: result.pads, cols: result.cols }
      }),
    )
    cleanupRemovedPads(preview.removed)
  }, [updateBoard, cleanupRemovedPads])

  const addScene = useCallback(() => {
    updateBoard((prev) => {
      if (prev.scenes.length >= MAX_SCENES) return prev
      const scene = createScene(`Scene ${prev.scenes.length + 1}`, true)
      return {
        ...prev,
        scenes: [...prev.scenes, scene],
        activeSceneId: scene.id,
      }
    })
  }, [updateBoard])

  const renameScene = useCallback(
    (sceneId: string, name: string) => {
      updateBoard((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...s, name } : s)),
      }))
    },
    [updateBoard],
  )

  const setSceneColor = useCallback(
    (sceneId: string, color: string | null) => {
      updateBoard((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...s, color } : s)),
      }))
    },
    [updateBoard],
  )

  const removeScene = useCallback(
    (sceneId: string) => {
      updateBoard((prev) => {
        if (prev.scenes.length <= 1) return prev
        const scenes = prev.scenes.filter((s) => s.id !== sceneId)
        const activeSceneId =
          prev.activeSceneId === sceneId ? scenes[0].id : prev.activeSceneId
        return { ...prev, scenes, activeSceneId }
      })
    },
    [updateBoard],
  )

  const setMasterVolume = useCallback(
    (masterVolume: number) => {
      updateBoard((prev) => ({ ...prev, masterVolume }))
    },
    [updateBoard],
  )

  const setAmbienceVolume = useCallback(
    (ambienceVolume: number) => {
      updateBoard((prev) => {
        prev.ambience.forEach((track) => {
          if (hasAmbiencePlayer(track.id)) {
            setAmbienceLoopVolume(track.id, track.volume, ambienceVolume)
          }
        })
        return { ...prev, ambienceVolume }
      })
    },
    [updateBoard],
  )

  const setLocale = useCallback(
    (locale: Locale) => {
      updateBoard((prev) => ({ ...prev, locale }))
    },
    [updateBoard],
  )

  const setSceneWidgetVisible = useCallback(
    (visible: boolean) => {
      updateBoard((prev) => ({ ...prev, sceneWidgetVisible: visible }))
      void window.ezApi?.setSceneWidgetVisible(visible)
    },
    [updateBoard],
  )

  const addAmbience = useCallback(async () => {
    try {
      const files = await importClipsInteractive()
      if (!files.length) return
      updateBoard((prev) => ({
        ...prev,
        ambience: [
          ...prev.ambience,
          ...files.map((file) => {
            const track = {
              id: createId(),
              name: file.name,
              filePath: file.filePath,
              fileUrl: file.fileUrl,
              source: file.source,
              sourceUrl: file.sourceUrl,
              volume: 1,
            }
            preloadClip(track.fileUrl)
            return track
          }),
        ],
      }))
      void refreshMediaFiles()
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add ambience')
    }
  }, [updateBoard, importClipsInteractive, refreshMediaFiles])

  const saveProfile = useCallback(
    async (name: string, asNew = false): Promise<boolean> => {
      if (!window.ezApi?.saveProfile) {
        setError('needsDesktop')
        return false
      }
      try {
        const boardToSave = asNew
          ? { ...boardRef.current, activeProfileId: null, activeProfileName: null }
          : boardRef.current
        const info = await window.ezApi.saveProfile(name, boardToSave)
        const marked = {
          ...boardToSave,
          activeProfileId: info.id,
          activeProfileName: info.name,
        }
        lastProfileFingerprintRef.current = profileFingerprint(marked)
        updateBoard((prev) => ({
          ...prev,
          activeProfileId: info.id,
          activeProfileName: info.name,
        }))
        await refreshProfiles()
        setError(null)
        return true
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to save profile')
        return false
      }
    },
    [updateBoard, refreshProfiles],
  )

  const loadProfile = useCallback(
    async (id: string) => {
      if (!window.ezApi?.loadProfile) {
        setError('needsDesktop')
        return
      }
      try {
        stopAllSfx()
        await stopAllAmbience(0)
        setPlayingAmbience({})
        const next = await window.ezApi.loadProfile(id)
        setBoard(next)
        lastProfileFingerprintRef.current = profileFingerprint(next)
        persist(next)
        void setOutputDevice(next.outputDeviceId)
        void configureDiscordFunnel({
          enabled: Boolean(next.discordFunnelEnabled),
          deviceId: next.discordFunnelDeviceId,
          gain: next.discordFunnelVolume ?? 1,
        })
        next.scenes.forEach((scene) => {
          scene.pads.forEach((p) => {
            if (p.clip) preloadClip(p.clip.fileUrl)
          })
        })
        next.ambience.forEach((t) => preloadClip(t.fileUrl))
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load profile')
      }
    },
    [persist],
  )

  const renameProfile = useCallback(
    async (id: string, name: string) => {
      if (!window.ezApi?.renameProfile) {
        setError('needsDesktop')
        return
      }
      const trimmed = name.trim()
      if (!trimmed) return
      try {
        const info = await window.ezApi.renameProfile(id, trimmed)
        if (boardRef.current.activeProfileId === id) {
          updateBoard((prev) => ({
            ...prev,
            activeProfileId: info.id,
            activeProfileName: info.name,
          }))
        }
        await refreshProfiles()
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to rename profile')
      }
    },
    [refreshProfiles, updateBoard],
  )

  const deleteProfile = useCallback(
    async (id: string) => {
      if (!window.ezApi?.deleteProfile) return
      try {
        await window.ezApi.deleteProfile(id)
        if (boardRef.current.activeProfileId === id) {
          updateBoard((prev) => ({
            ...prev,
            activeProfileId: null,
            activeProfileName: null,
          }))
          lastProfileFingerprintRef.current = null
        }
        await refreshProfiles()
        setError(null)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to delete profile')
      }
    },
    [refreshProfiles, updateBoard],
  )

  const openMediaFolder = useCallback(async () => {
    if (!window.ezApi?.openMediaFolder) {
      setError('needsDesktop')
      return
    }
    await window.ezApi.openMediaFolder()
  }, [])

  const pickMediaFolder = useCallback(async () => {
    if (!window.ezApi?.pickMediaFolder) {
      setError('needsDesktop')
      return
    }
    const next = await window.ezApi.pickMediaFolder()
    if (next) {
      setMediaInfo(next)
      await refreshProfiles()
      await refreshMediaFiles()
    }
  }, [refreshProfiles, refreshMediaFiles])

  const resetMediaFolder = useCallback(async () => {
    if (!window.ezApi?.resetMediaFolder) {
      setError('needsDesktop')
      return
    }
    setMediaInfo(await window.ezApi.resetMediaFolder())
    await refreshProfiles()
    await refreshMediaFiles()
  }, [refreshProfiles, refreshMediaFiles])

  useEffect(() => {
    if (optionsOpen) {
      void refreshProfiles()
      void refreshMediaInfo()
    }
  }, [optionsOpen, refreshProfiles, refreshMediaInfo])

  useEffect(() => {
    if (!window.ezApi?.onWidgetPosition) return
    return window.ezApi.onWidgetPosition((position) => {
      updateBoard((prev) => {
        const cur = prev.sceneWidgetPosition
        if (cur && cur.x === position.x && cur.y === position.y) return prev
        return { ...prev, sceneWidgetPosition: position }
      })
    })
  }, [updateBoard])

  useEffect(() => {
    if (!window.ezApi?.onWidgetZoom) return
    return window.ezApi.onWidgetZoom((zoom) => {
      updateBoard((prev) => {
        if (prev.sceneWidgetZoom === zoom) return prev
        return { ...prev, sceneWidgetZoom: zoom }
      })
    })
  }, [updateBoard])

  useEffect(() => {
    if (!window.ezApi?.onWindowSize) return
    return window.ezApi.onWindowSize((size) => {
      updateBoard((prev) => {
        const cur = prev.windowSize
        if (cur && cur.width === size.width && cur.height === size.height) return prev
        return { ...prev, windowSize: size }
      })
    })
  }, [updateBoard])

  const removeAmbience = useCallback(
    async (id: string) => {
      const track = boardRef.current.ambience.find((t) => t.id === id)
      if (!track) return
      await stopAmbienceLoop(id, 0)
      setPlayingAmbience((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
      unloadClip(track.fileUrl)
      updateBoard((prev) => ({
        ...prev,
        ambience: prev.ambience.filter((t) => t.id !== id),
      }))
      if (window.ezApi) {
        try {
          await window.ezApi.deleteClipFile(track.filePath)
        } catch {
          // ignore
        }
      }
      void refreshMediaFiles()
    },
    [updateBoard, refreshMediaFiles],
  )

  const setAmbienceTrackVolume = useCallback(
    (id: string, volume: number) => {
      updateBoard((prev) => {
        const ambience = prev.ambience.map((t) => (t.id === id ? { ...t, volume } : t))
        const track = ambience.find((t) => t.id === id)
        if (track && hasAmbiencePlayer(id)) {
          setAmbienceLoopVolume(id, volume, prev.ambienceVolume)
        }
        return { ...prev, ambience }
      })
    },
    [updateBoard],
  )

  const playAmbience = useCallback(async (id: string) => {
    const track = boardRef.current.ambience.find((t) => t.id === id)
    if (!track) return
    if (isAmbiencePlaying(id)) return
    if (isAmbiencePaused(id)) {
      const ok = await resumeAmbienceLoop(id)
      setPlayingAmbience((prev) => ({ ...prev, [id]: ok }))
      if (!ok) setError('playbackFailed')
      return
    }
    const ok = await playAmbienceLoop(
      id,
      track.fileUrl,
      track.volume,
      boardRef.current.ambienceVolume,
    )
    setPlayingAmbience((prev) => ({ ...prev, [id]: ok }))
    if (!ok) setError('playbackFailed')
  }, [])

  const pauseAmbience = useCallback((id: string) => {
    if (!isAmbiencePlaying(id)) return
    pauseAmbienceLoop(id)
    setPlayingAmbience((prev) => ({ ...prev, [id]: false }))
  }, [])

  const stopAmbienceTrack = useCallback(async (id: string) => {
    setPlayingAmbience((prev) => ({ ...prev, [id]: false }))
    await stopAmbienceLoop(id)
  }, [])

  const toggleAmbience = useCallback(
    async (id: string) => {
      if (isAmbiencePlaying(id)) {
        pauseAmbience(id)
        return
      }
      await playAmbience(id)
    },
    [pauseAmbience, playAmbience],
  )

  const stopAmbience = useCallback(() => {
    setPlayingAmbience({})
    void stopAllAmbience()
  }, [])

  useEffect(() => {
    if (!window.ezApi?.onQuitPrompt) return
    return window.ezApi.onQuitPrompt(() => {
      const board = boardRef.current
      const hasActiveProfile = Boolean(board.activeProfileId)
      const fingerprint = profileFingerprint(board)
      const dirty =
        lastProfileFingerprintRef.current === null
          ? true
          : fingerprint !== lastProfileFingerprintRef.current
      const shouldPrompt = hasActiveProfile
        ? dirty
        : boardHasSavableContent(board)
      return {
        shouldPrompt,
        hasActiveProfile,
        profileName: board.activeProfileName ?? null,
        labels: quitLabelsFor(board.locale, hasActiveProfile, board.activeProfileName ?? null),
      }
    })
  }, [])

  useEffect(() => {
    if (!window.ezApi?.onQuitAskProfileName) return
    return window.ezApi.onQuitAskProfileName((labels) => {
      return new Promise<string | null>((resolve) => {
        if (profileNameResolver.current) {
          profileNameResolver.current(null)
        }
        profileNameResolver.current = resolve
        const locale = boardRef.current.locale
        const t = messages[locale] ?? messages.en
        setProfileNamePrompt({
          title: labels.prompt || t.quitSaveAsPrompt,
          defaultName: labels.defaultName || t.profileNamePlaceholder,
        })
      })
    })
  }, [])

  const resolveProfileNamePrompt = useCallback((name: string | null) => {
    const resolve = profileNameResolver.current
    profileNameResolver.current = null
    setProfileNamePrompt(null)
    resolve?.(name && name.trim() ? name.trim() : null)
  }, [])

  useEffect(() => {
    if (!window.ezApi?.onQuitSaveProfile) return
    return window.ezApi.onQuitSaveProfile(async (payload) => {
      const name =
        typeof payload.name === 'string' && payload.name.trim()
          ? payload.name.trim()
          : messages[boardRef.current.locale]?.profileNamePlaceholder ||
            messages.en.profileNamePlaceholder
      if (saveTimer.current) {
        window.clearTimeout(saveTimer.current)
        saveTimer.current = null
        void window.ezApi?.saveBoard(boardRef.current)
      }
      const ok = await saveProfile(name, Boolean(payload.asNew))
      if (!ok) {
        const locale = boardRef.current.locale
        throw new Error(
          messages[locale]?.profileSaveFailed || messages.en.profileSaveFailed,
        )
      }
    })
  }, [saveProfile])

  return {
    board,
    activeScene,
    ready,
    appVersion,
    error,
    flashId,
    editMode,
    optionsOpen,
    bindingPadId,
    bindingSceneCycle,
    meterLevel,
    playingAmbience,
    importPrompt,
    profileNamePrompt,
    profiles,
    mediaInfo,
    mediaFiles,
    mediaTree,
    mediaFilesLoading,
    createMediaFolder,
    deleteMediaEntry,
    moveMediaEntry,
    setError,
    setEditMode,
    setOptionsOpen,
    triggerPad,
    triggerByHotkey,
    handleSceneCombo,
    assignToPad,
    assignMediaToPad,
    setOutputDeviceId,
    setDiscordFunnelEnabled,
    setDiscordFunnelDeviceId,
    setDiscordFunnelVolume,
    clearPad,
    setPadVolume,
    renamePad,
    setPadHotkey,
    setPadColor,
    randomizeActiveScenePadColors,
    startBind,
    startSceneCycleBind,
    cancelBind,
    setSceneCycleCombo,
    addGridRow,
    addGridCol,
    removeGridRow,
    removeGridCol,
    setActiveScene,
    addScene,
    renameScene,
    setSceneColor,
    removeScene,
    setMasterVolume,
    setAmbienceVolume,
    setLocale,
    setSceneWidgetVisible,
    addAmbience,
    removeAmbience,
    setAmbienceTrackVolume,
    playAmbience,
    pauseAmbience,
    stopAmbienceTrack,
    toggleAmbience,
    stopAmbience,
    stopAllSfx,
    stopAll,
    resolveImportPrompt,
    resolveProfileNamePrompt,
    saveProfile,
    loadProfile,
    renameProfile,
    deleteProfile,
    openMediaFolder,
    pickMediaFolder,
    resetMediaFolder,
    refreshProfiles,
    refreshMediaFiles,
  }
}
