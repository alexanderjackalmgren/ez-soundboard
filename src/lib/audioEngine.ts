/** Per-clip player: HTMLAudio for reliable ezsound:// playback; Web Audio for boost > 100%. */
import {
  discordPlayOneShot,
  discordSetLoopGain,
  discordStartLoop,
  discordStopAllLoops,
  discordStopLoop,
  isDiscordTapEnabled,
} from './discordTap'

const audioCache = new Map<string, HTMLAudioElement>()
const bufferCache = new Map<string, AudioBuffer>()

interface LoopPlayer {
  audio: HTMLAudioElement
  targetGain: number
  fadeTimer: number | null
  envelopeBound: boolean
}

const loopPlayers = new Map<string, LoopPlayer>()

interface ActiveSfx {
  stop: () => void
}

/** Live one-shot SFX so Stop SFX can halt them. */
const activeSfx = new Set<ActiveSfx>()

let audioCtx: AudioContext | null = null
let unlockBound = false
/** Empty string = system default output */
let outputDeviceId = ''
/** When Discord is streaming, pads/ambience go to the bot only (no local speakers). */
let suppressLocalPlayback = false

const AMBIENCE_FADE_MS = 900
const AMBIENCE_LOOP_EDGE_MS = 750
const HOLD_REPEAT_MS = 140

function bindAudioUnlock(): void {
  if (unlockBound || typeof window === 'undefined') return
  unlockBound = true
  const unlock = () => {
    void ensureAudioContext()
    window.removeEventListener('pointerdown', unlock)
    window.removeEventListener('keydown', unlock)
  }
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('keydown', unlock)
}

bindAudioUnlock()

async function applySinkId(audio: HTMLAudioElement): Promise<void> {
  const sink = audio as HTMLAudioElement & {
    setSinkId?: (id: string) => Promise<void>
  }
  if (typeof sink.setSinkId !== 'function') return
  try {
    await sink.setSinkId(outputDeviceId)
  } catch (err) {
    console.warn('setSinkId failed', outputDeviceId || '(default)', err)
  }
}

async function ensureAudioContext(): Promise<AudioContext> {
  const sinkOpts =
    outputDeviceId && typeof window !== 'undefined'
      ? ({ sinkId: outputDeviceId } as AudioContextOptions & { sinkId?: string })
      : undefined

  if (!audioCtx || audioCtx.state === 'closed') {
    bufferCache.clear()
    try {
      audioCtx = sinkOpts ? new AudioContext(sinkOpts) : new AudioContext()
    } catch {
      audioCtx = new AudioContext()
    }
  }
  if (audioCtx.state === 'suspended') {
    try {
      await audioCtx.resume()
    } catch {
      // stay suspended; HTML path still works
    }
  }
  return audioCtx
}

/** Persist preferred audio output. Empty / null = system default. */
export async function setOutputDevice(deviceId: string | null | undefined): Promise<void> {
  outputDeviceId = typeof deviceId === 'string' ? deviceId : ''

  if (audioCtx && audioCtx.state !== 'closed') {
    try {
      await audioCtx.close()
    } catch {
      // ignore
    }
    audioCtx = null
    bufferCache.clear()
  }

  const tasks: Promise<void>[] = []
  for (const audio of audioCache.values()) tasks.push(applySinkId(audio))
  for (const player of loopPlayers.values()) tasks.push(applySinkId(player.audio))
  await Promise.all(tasks)
}

export function getOutputDeviceId(): string {
  return outputDeviceId
}

function getOrCreateAudio(fileUrl: string): HTMLAudioElement {
  let audio = audioCache.get(fileUrl)
  if (!audio) {
    audio = new Audio(fileUrl)
    audio.preload = 'auto'
    audioCache.set(fileUrl, audio)
    void applySinkId(audio)
  }
  return audio
}

async function getAudioBuffer(fileUrl: string): Promise<AudioBuffer> {
  const cached = bufferCache.get(fileUrl)
  if (cached) return cached
  const ctx = await ensureAudioContext()
  const response = await fetch(fileUrl)
  if (!response.ok) throw new Error(`Failed to fetch clip (${response.status})`)
  const data = await response.arrayBuffer()
  const buffer = await ctx.decodeAudioData(data.slice(0))
  bufferCache.set(fileUrl, buffer)
  return buffer
}

function playHtmlClip(fileUrl: string, volume: number): void {
  const level = Math.min(1, Math.max(0, volume))
  const base = getOrCreateAudio(fileUrl)
  const audio = base.cloneNode(true) as HTMLAudioElement
  audio.volume = level
  void applySinkId(audio)

  const entry: ActiveSfx = {
    stop: () => {
      audio.pause()
      audio.currentTime = 0
      activeSfx.delete(entry)
    },
  }
  activeSfx.add(entry)
  audio.addEventListener('ended', () => activeSfx.delete(entry), { once: true })

  void audio.play().catch((err) => {
    console.error('SFX play failed', fileUrl, err)
    activeSfx.delete(entry)
  })
}

async function playBoostedClip(fileUrl: string, gainValue: number): Promise<void> {
  const ctx = await ensureAudioContext()
  if (ctx.state !== 'running') {
    playHtmlClip(fileUrl, 1)
    return
  }

  let stopped = false
  let source: AudioBufferSourceNode | null = null

  const entry: ActiveSfx = {
    stop: () => {
      if (stopped) return
      stopped = true
      try {
        source?.stop()
      } catch {
        // already stopped
      }
      activeSfx.delete(entry)
    },
  }
  activeSfx.add(entry)

  try {
    const buffer = await getAudioBuffer(fileUrl)
    if (stopped) return
    source = ctx.createBufferSource()
    source.buffer = buffer
    const gainNode = ctx.createGain()
    gainNode.gain.value = gainValue
    source.connect(gainNode)
    gainNode.connect(ctx.destination)
    source.onended = () => {
      activeSfx.delete(entry)
    }
    source.start(0)
  } catch (err) {
    console.error('SFX boost failed, falling back', fileUrl, err)
    activeSfx.delete(entry)
    playHtmlClip(fileUrl, 1)
  }
}

/**
 * Play a one-shot clip.
 * Pad volume is 0–2 (100% = 1, boost up to 200%); master remains 0–1.
 * Returns a meter level 0–1.
 */
export function setSuppressLocalPlayback(suppress: boolean): void {
  suppressLocalPlayback = suppress
  if (suppress) {
    // Kill any in-flight local SFX; mute ambience locally and mirror to Discord.
    stopAllSfx()
    for (const [id, player] of loopPlayers) {
      player.audio.volume = 0
      if (!player.audio.paused && isDiscordTapEnabled()) {
        const src = player.audio.currentSrc || player.audio.src
        if (src) void discordStartLoop(id, src, player.targetGain)
      }
    }
  } else {
    for (const player of loopPlayers.values()) {
      if (player.fadeTimer == null) applyLoopEnvelope(player)
    }
  }
}

export function isLocalPlaybackSuppressed(): boolean {
  return suppressLocalPlayback
}

export function playClip(fileUrl: string, volume: number, masterVolume: number): number {
  const padGain = Math.min(2, Math.max(0, volume))
  const master = Math.min(1, Math.max(0, masterVolume))
  const gainValue = padGain * master
  const meterLevel = Math.min(1, gainValue)

  if (!suppressLocalPlayback) {
    if (gainValue <= 1) {
      playHtmlClip(fileUrl, gainValue)
    } else {
      void playBoostedClip(fileUrl, gainValue)
    }
  }

  if (isDiscordTapEnabled()) {
    void discordPlayOneShot(fileUrl, gainValue)
  }

  return meterLevel
}

/** Suggested interval for hold-to-repeat pad triggers (ms). */
export const PAD_HOLD_REPEAT_MS = HOLD_REPEAT_MS

/** Stop triggered SFX only — does not touch ambience loops. */
export function stopAllSfx(): void {
  for (const entry of [...activeSfx]) entry.stop()
  activeSfx.clear()

  for (const audio of audioCache.values()) {
    audio.pause()
    audio.currentTime = 0
  }
}

function clearFade(player: LoopPlayer): void {
  if (player.fadeTimer != null) {
    window.clearInterval(player.fadeTimer)
    player.fadeTimer = null
  }
}

function applyLoopEnvelope(player: LoopPlayer): void {
  const { audio, targetGain } = player
  if (suppressLocalPlayback) {
    audio.volume = 0
    return
  }
  const duration = audio.duration
  if (!Number.isFinite(duration) || duration <= 0) {
    audio.volume = targetGain
    return
  }
  const edge = Math.min(AMBIENCE_LOOP_EDGE_MS / 1000, duration / 3)
  const t = audio.currentTime
  let scale = 1
  if (t < edge) scale = t / edge
  else if (t > duration - edge) scale = Math.max(0, (duration - t) / edge)
  audio.volume = Math.min(1, Math.max(0, targetGain * scale))
}

function bindLoopEnvelope(player: LoopPlayer): void {
  if (player.envelopeBound) return
  player.envelopeBound = true
  player.audio.addEventListener('timeupdate', () => {
    if (player.fadeTimer != null) return
    applyLoopEnvelope(player)
  })
}

function fadeAmbienceTo(
  player: LoopPlayer,
  toVolume: number,
  durationMs: number,
  onDone?: () => void,
): void {
  clearFade(player)
  const audio = player.audio
  const from = audio.volume
  const start = performance.now()

  if (durationMs <= 0) {
    audio.volume = Math.min(1, Math.max(0, toVolume))
    onDone?.()
    return
  }

  player.fadeTimer = window.setInterval(() => {
    const t = Math.min(1, (performance.now() - start) / durationMs)
    audio.volume = from + (toVolume - from) * t
    if (t >= 1) {
      clearFade(player)
      audio.volume = Math.min(1, Math.max(0, toVolume))
      onDone?.()
    }
  }, 32)
}

export async function playAmbienceLoop(
  id: string,
  fileUrl: string,
  volume: number,
  ambienceVolume: number,
): Promise<boolean> {
  await stopAmbienceLoop(id, 0)
  const audio = new Audio(fileUrl)
  audio.loop = true
  audio.dataset.ambience = id
  const targetGain = Math.min(1, Math.max(0, volume * ambienceVolume))
  audio.volume = 0
  await applySinkId(audio)
  const player: LoopPlayer = {
    audio,
    targetGain,
    fadeTimer: null,
    envelopeBound: false,
  }
  loopPlayers.set(id, player)
  bindLoopEnvelope(player)
  try {
    await audio.play()
    if (suppressLocalPlayback) {
      audio.volume = 0
    } else {
      fadeAmbienceTo(player, targetGain, AMBIENCE_FADE_MS)
    }
    if (isDiscordTapEnabled()) {
      void discordStartLoop(id, fileUrl, targetGain)
    }
    return true
  } catch (err) {
    console.error('Ambience play failed', fileUrl, err)
    loopPlayers.delete(id)
    return false
  }
}

export function setAmbienceLoopVolume(
  id: string,
  volume: number,
  ambienceVolume: number,
): void {
  const player = loopPlayers.get(id)
  if (!player) return
  player.targetGain = Math.min(1, Math.max(0, volume * ambienceVolume))
  if (player.fadeTimer == null) applyLoopEnvelope(player)
  if (isDiscordTapEnabled()) discordSetLoopGain(id, player.targetGain)
}

export function pauseAmbienceLoop(id: string): void {
  const player = loopPlayers.get(id)
  if (!player || player.audio.paused) return
  clearFade(player)
  applyLoopEnvelope(player)
  player.audio.pause()
  discordStopLoop(id)
}

export async function resumeAmbienceLoop(id: string): Promise<boolean> {
  const player = loopPlayers.get(id)
  if (!player) return false
  if (!player.audio.paused) return true
  try {
    await player.audio.play()
    fadeAmbienceTo(player, player.targetGain, Math.min(320, AMBIENCE_FADE_MS))
    if (isDiscordTapEnabled()) {
      const src = player.audio.src
      void discordStartLoop(id, src, player.targetGain)
    }
    return true
  } catch (err) {
    console.error('Ambience resume failed', err)
    return false
  }
}

export function stopAmbienceLoop(id: string, fadeMs = AMBIENCE_FADE_MS): Promise<void> {
  const player = loopPlayers.get(id)
  if (!player) return Promise.resolve()

  return new Promise((resolve) => {
    const finish = () => {
      player.audio.pause()
      player.audio.currentTime = 0
      clearFade(player)
      if (loopPlayers.get(id) === player) loopPlayers.delete(id)
      discordStopLoop(id)
      resolve()
    }

    if (fadeMs <= 0 || player.audio.paused) {
      finish()
      return
    }

    fadeAmbienceTo(player, 0, fadeMs, finish)
  })
}

export async function stopAllAmbience(fadeMs = AMBIENCE_FADE_MS): Promise<void> {
  await Promise.all([...loopPlayers.keys()].map((id) => stopAmbienceLoop(id, fadeMs)))
  discordStopAllLoops()
}

export function hasAmbiencePlayer(id: string): boolean {
  return loopPlayers.has(id)
}

export function isAmbiencePlaying(id: string): boolean {
  const player = loopPlayers.get(id)
  return Boolean(player && !player.audio.paused)
}

export function isAmbiencePaused(id: string): boolean {
  const player = loopPlayers.get(id)
  return Boolean(player && player.audio.paused)
}

export interface AmbienceTransport {
  active: boolean
  playing: boolean
  paused: boolean
  currentTime: number
  duration: number
}

export function getAmbienceTransport(id: string): AmbienceTransport | null {
  const player = loopPlayers.get(id)
  if (!player) return null
  const { audio } = player
  const duration = Number.isFinite(audio.duration) ? Math.max(0, audio.duration) : 0
  return {
    active: true,
    playing: !audio.paused,
    paused: audio.paused,
    currentTime: Number.isFinite(audio.currentTime) ? Math.max(0, audio.currentTime) : 0,
    duration,
  }
}

export function stopAll(): void {
  stopAllSfx()
  void stopAllAmbience(0)
}

export function preloadClip(fileUrl: string): void {
  getOrCreateAudio(fileUrl)
}

export function unloadClip(fileUrl: string): void {
  const audio = audioCache.get(fileUrl)
  if (audio) {
    audio.pause()
    audioCache.delete(fileUrl)
  }
  bufferCache.delete(fileUrl)
}
