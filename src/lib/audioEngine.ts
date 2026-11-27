/** Lightweight per-clip player with independent volumes + ambience loops. */

const audioCache = new Map<string, HTMLAudioElement>()
const bufferCache = new Map<string, AudioBuffer>()
const loopPlayers = new Map<string, HTMLAudioElement>()

interface ActiveSfx {
  stop: () => void
}

/** Live one-shot SFX so Stop SFX can halt them (supports gain > 1). */
const activeSfx = new Set<ActiveSfx>()

let audioCtx: AudioContext | null = null

function getAudioContext(): AudioContext {
  if (!audioCtx) {
    audioCtx = new AudioContext()
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume()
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
  const response = await fetch(fileUrl)
  if (!response.ok) throw new Error(`Failed to fetch clip (${response.status})`)
  const data = await response.arrayBuffer()
  const buffer = await getAudioContext().decodeAudioData(data.slice(0))
  bufferCache.set(fileUrl, buffer)
  return buffer
}

/**
 * Play a one-shot clip.
 * Pad volume is 0–2 (100% = 1, boost up to 200%); master remains 0–1.
 * Returns a meter level 0–1 (200% + master 100% → 1).
 */
export function playClip(fileUrl: string, volume: number, masterVolume: number): number {
  const padGain = Math.min(2, Math.max(0, volume))
  const master = Math.min(1, Math.max(0, masterVolume))
  const gainValue = padGain * master
  const meterLevel = Math.min(1, gainValue)

  const ctx = getAudioContext()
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

  void (async () => {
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
      console.error('SFX play failed', fileUrl, err)
      activeSfx.delete(entry)
    }
  })()

  getOrCreateAudio(fileUrl)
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
  void getAudioBuffer(fileUrl).catch(() => {
    // preload best-effort
  })
}

export function unloadClip(fileUrl: string): void {
  const audio = audioCache.get(fileUrl)
  if (audio) {
    audio.pause()
    audioCache.delete(fileUrl)
  }
  bufferCache.delete(fileUrl)
}
