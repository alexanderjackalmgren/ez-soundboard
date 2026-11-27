/** Per-clip player: HTMLAudio for reliable ezsound:// playback; Web Audio for boost > 100%. */

const audioCache = new Map<string, HTMLAudioElement>()
const bufferCache = new Map<string, AudioBuffer>()
const loopPlayers = new Map<string, HTMLAudioElement>()

interface ActiveSfx {
  stop: () => void
}

/** Live one-shot SFX so Stop SFX can halt them. */
const activeSfx = new Set<ActiveSfx>()

let audioCtx: AudioContext | null = null
let unlockBound = false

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

async function ensureAudioContext(): Promise<AudioContext> {
  if (!audioCtx || audioCtx.state === 'closed') {
    bufferCache.clear()
    audioCtx = new AudioContext()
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

function getOrCreateAudio(fileUrl: string): HTMLAudioElement {
  let audio = audioCache.get(fileUrl)
  if (!audio) {
    audio = new Audio(fileUrl)
    audio.preload = 'auto'
    audioCache.set(fileUrl, audio)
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
    // Can't boost reliably — fall back to full HTML volume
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
export function playClip(fileUrl: string, volume: number, masterVolume: number): number {
  const padGain = Math.min(2, Math.max(0, volume))
  const master = Math.min(1, Math.max(0, masterVolume))
  const gainValue = padGain * master
  const meterLevel = Math.min(1, gainValue)

  // HTMLAudio is the reliable path for ezsound:// — use it whenever boost isn't needed.
  if (gainValue <= 1) {
    playHtmlClip(fileUrl, gainValue)
  } else {
    void playBoostedClip(fileUrl, gainValue)
  }

  return meterLevel
}

/** Stop triggered SFX only — does not touch ambience loops. */
export function stopAllSfx(): void {
  for (const entry of [...activeSfx]) entry.stop()
  activeSfx.clear()

  for (const audio of audioCache.values()) {
    audio.pause()
    audio.currentTime = 0
  }
}

export async function playAmbienceLoop(
  id: string,
  fileUrl: string,
  volume: number,
  ambienceVolume: number,
): Promise<boolean> {
  stopAmbienceLoop(id)
  const audio = new Audio(fileUrl)
  audio.loop = true
  audio.dataset.ambience = id
  audio.volume = Math.min(1, Math.max(0, volume * ambienceVolume))
  loopPlayers.set(id, audio)
  try {
    await audio.play()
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
  const audio = loopPlayers.get(id)
  if (!audio) return
  audio.volume = Math.min(1, Math.max(0, volume * ambienceVolume))
}

export function stopAmbienceLoop(id: string): void {
  const audio = loopPlayers.get(id)
  if (!audio) return
  audio.pause()
  audio.currentTime = 0
  loopPlayers.delete(id)
}

export function stopAllAmbience(): void {
  for (const id of [...loopPlayers.keys()]) stopAmbienceLoop(id)
}

export function isAmbiencePlaying(id: string): boolean {
  const audio = loopPlayers.get(id)
  return Boolean(audio && !audio.paused)
}

export function stopAll(): void {
  stopAllSfx()
  stopAllAmbience()
}

export function preloadClip(fileUrl: string): void {
  getOrCreateAudio(fileUrl)
  // Don't decode into Web Audio on boot — that races a suspended context and can
  // leave bad cache entries. HTMLAudio preload is enough for the common path.
}

export function unloadClip(fileUrl: string): void {
  const audio = audioCache.get(fileUrl)
  if (audio) {
    audio.pause()
    audioCache.delete(fileUrl)
  }
  bufferCache.delete(fileUrl)
}
