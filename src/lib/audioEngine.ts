/** Lightweight per-clip Web Audio player with independent volumes + ambience loops. */

const audioCache = new Map<string, HTMLAudioElement>()
const loopPlayers = new Map<string, HTMLAudioElement>()

function getOrCreateAudio(fileUrl: string): HTMLAudioElement {
  let audio = audioCache.get(fileUrl)
  if (!audio) {
    audio = new Audio(fileUrl)
    audio.preload = 'auto'
    audioCache.set(fileUrl, audio)
  }
  return audio
}

/** Effective output level 0–1 after clip × master. */
export function playClip(fileUrl: string, volume: number, masterVolume: number): number {
  const effective = Math.min(1, Math.max(0, volume * masterVolume))
  // Fresh element per trigger — cloneNode can drop playable media state in Electron
  const audio = new Audio(fileUrl)
  audio.volume = effective
  void audio.play().catch((err) => {
    console.error('SFX play failed', fileUrl, err)
  })
  // Keep a warm preload entry for subsequent hits
  getOrCreateAudio(fileUrl)
  return effective
}

export function stopAllSfx(): void {
  for (const audio of audioCache.values()) {
    audio.pause()
    audio.currentTime = 0
  }
  document.querySelectorAll<HTMLAudioElement>('audio:not([data-ambience])').forEach((el) => {
    el.pause()
    el.currentTime = 0
  })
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
}

export function unloadClip(fileUrl: string): void {
  const audio = audioCache.get(fileUrl)
  if (audio) {
    audio.pause()
    audioCache.delete(fileUrl)
  }
}
