/** Lightweight per-clip Web Audio player with independent volumes. */

const audioCache = new Map<string, HTMLAudioElement>()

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
  const base = getOrCreateAudio(fileUrl)
  const audio = base.cloneNode(true) as HTMLAudioElement
  audio.volume = effective
  void audio.play().catch(() => {
    // Autoplay / decode errors are non-fatal for a soundboard pad miss
  })
  return effective
}

export function stopAll(): void {
  for (const audio of audioCache.values()) {
    audio.pause()
    audio.currentTime = 0
  }
  document.querySelectorAll('audio').forEach((el) => {
    el.pause()
    el.currentTime = 0
  })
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
