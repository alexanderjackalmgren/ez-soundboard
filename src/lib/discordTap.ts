/**
 * Mixes decoded clips + optional funnel input into a 48 kHz mono s16le stream
 * for the Discord relay.
 *
 * The renderer fills a main-process jitter buffer; Electron main paces exact
 * 20ms frames to the relay (so alt-tab does not chop the Discord clock).
 */

const SAMPLE_RATE = 48000
const FRAME_SAMPLES = 960 // 20ms
const FRAME_MS = 20
const FUNNEL_CAP = SAMPLE_RATE * 2 // ~2s ring
/** Prefill ~200ms so the relay jitter buffer fills quickly on start. */
const PREFILL_FRAMES = 10

type Voice = {
  buffer: Float32Array
  cursor: number
  gain: number
  loop: boolean
  id: string
}

let enabled = false
let pumpTimer: number | null = null
let nextFrameAt = 0
const voices = new Map<string, Voice>()
const decodeCache = new Map<string, Float32Array>()
let decodeCtx: AudioContext | null = null
let voiceSeq = 0

const funnelRing = new Float32Array(FUNNEL_CAP)
let funnelWrite = 0
let funnelRead = 0
let funnelGain = 1
let funnelActive = false

function funnelAvailable(): number {
  return (funnelWrite - funnelRead + FUNNEL_CAP) % FUNNEL_CAP
}

function ensureDecodeCtx(): AudioContext {
  if (!decodeCtx) decodeCtx = new AudioContext({ sampleRate: SAMPLE_RATE })
  return decodeCtx
}

async function loadClipBytes(fileUrl: string): Promise<ArrayBuffer> {
  if (fileUrl.startsWith('ezsound:') && window.ezApi?.readMediaBytes) {
    const bytes = await window.ezApi.readMediaBytes(fileUrl)
    if (!bytes) throw new Error('media read failed')
    return bytes
  }
  const response = await fetch(fileUrl)
  if (!response.ok) throw new Error(`decode fetch ${response.status}`)
  return response.arrayBuffer()
}

/** Decode any clip to mono 48 kHz without OfflineAudioContext length limits. */
async function decodeMono48k(fileUrl: string): Promise<Float32Array> {
  const cached = decodeCache.get(fileUrl)
  if (cached) return cached

  const raw = await loadClipBytes(fileUrl)
  const ctx = ensureDecodeCtx()
  if (ctx.state === 'suspended') await ctx.resume()
  const audioBuf = await ctx.decodeAudioData(raw.slice(0))

  const channels = audioBuf.numberOfChannels
  const srcRate = audioBuf.sampleRate
  const srcLen = audioBuf.length
  const outLen = Math.max(1, Math.round((srcLen * SAMPLE_RATE) / srcRate))
  const out = new Float32Array(outLen)
  const chans: Float32Array[] = []
  for (let c = 0; c < channels; c++) chans.push(audioBuf.getChannelData(c))

  for (let i = 0; i < outLen; i++) {
    const srcPos = (i * srcRate) / SAMPLE_RATE
    const i0 = Math.min(srcLen - 1, Math.floor(srcPos))
    const i1 = Math.min(srcLen - 1, i0 + 1)
    const frac = srcPos - i0
    let s0 = 0
    let s1 = 0
    for (let c = 0; c < channels; c++) {
      s0 += chans[c][i0] ?? 0
      s1 += chans[c][i1] ?? 0
    }
    s0 /= channels
    s1 /= channels
    out[i] = s0 * (1 - frac) + s1 * frac
  }

  decodeCache.set(fileUrl, out)
  return out
}

export function discordFunnelPush(samples: ArrayLike<number>): void {
  if (!funnelActive) return
  for (let i = 0; i < samples.length; i++) {
    funnelRing[funnelWrite] = samples[i] ?? 0
    funnelWrite = (funnelWrite + 1) % FUNNEL_CAP
    if (funnelWrite === funnelRead) {
      funnelRead = (funnelRead + 1) % FUNNEL_CAP
    }
  }
  ensurePump()
}

export function setDiscordFunnelGain(gain: number): void {
  funnelGain = Math.min(2, Math.max(0, gain))
}

export function setDiscordFunnelActive(active: boolean): void {
  funnelActive = active
  if (!active) {
    funnelWrite = 0
    funnelRead = 0
    funnelRing.fill(0)
  } else {
    ensurePump()
  }
}

function mixFrame(): Int16Array {
  const out = new Float32Array(FRAME_SAMPLES)

  const finished: string[] = []
  for (const [id, voice] of voices) {
    for (let i = 0; i < FRAME_SAMPLES; i++) {
      if (voice.cursor >= voice.buffer.length) {
        if (voice.loop) voice.cursor = 0
        else {
          finished.push(id)
          break
        }
      }
      out[i] += voice.buffer[voice.cursor++] * voice.gain
    }
  }
  for (const id of finished) voices.delete(id)

  if (funnelActive) {
    for (let i = 0; i < FRAME_SAMPLES; i++) {
      if (funnelAvailable() > 0) {
        out[i] += funnelRing[funnelRead] * funnelGain
        funnelRead = (funnelRead + 1) % FUNNEL_CAP
      }
    }
  }

  const pcm = new Int16Array(FRAME_SAMPLES)
  for (let i = 0; i < FRAME_SAMPLES; i++) {
    pcm[i] = Math.max(-32768, Math.min(32767, out[i] * 32767))
  }
  return pcm
}

function hasAudibleWork(): boolean {
  // While the funnel capture is open, keep the Discord clock fed even if the
  // ScriptProcessor ring briefly runs dry — gaps → player underrun → bitcrush.
  return voices.size > 0 || funnelActive
}

function sendFrame(): void {
  if (!window.ezApi?.discordSendPcm) return
  if (!hasAudibleWork()) return
  const frame = mixFrame()
  const copy = new Int16Array(frame)
  window.ezApi.discordSendPcm(new Uint8Array(copy.buffer, copy.byteOffset, copy.byteLength))
}

function pumpTick(): void {
  if (!enabled) return
  if (!hasAudibleWork()) {
    nextFrameAt = 0
    return
  }
  const now = performance.now()
  if (nextFrameAt === 0) nextFrameAt = now

  // Stay a little ahead of the main-process 20ms clock while audio is active.
  let frames = 0
  while (nextFrameAt <= now + PREFILL_FRAMES * FRAME_MS && frames < 12) {
    sendFrame()
    nextFrameAt += FRAME_MS
    frames++
  }
  if (nextFrameAt < now - 200) nextFrameAt = now
}

function ensurePump(): void {
  if (pumpTimer != null) return
  nextFrameAt = 0
  pumpTimer = window.setInterval(pumpTick, 10)
}

function stopPump(): void {
  if (pumpTimer != null) {
    window.clearInterval(pumpTimer)
    pumpTimer = null
  }
  nextFrameAt = 0
}

export function setDiscordTapEnabled(next: boolean): void {
  enabled = next
  if (!enabled) {
    voices.clear()
    stopPump()
  } else {
    ensurePump()
  }
}

export function isDiscordTapEnabled(): boolean {
  return enabled
}

export async function discordPlayOneShot(fileUrl: string, gain: number): Promise<void> {
  if (!enabled) return
  try {
    const buffer = await decodeMono48k(fileUrl)
    if (!buffer.length) throw new Error('empty decode')
    const id = `sfx-${voiceSeq++}`
    voices.set(id, {
      buffer,
      cursor: 0,
      gain: Math.min(2, Math.max(0, gain)),
      loop: false,
      id,
    })
    ensurePump()
  } catch (err) {
    console.error('discord tap one-shot failed', fileUrl, err)
  }
}

export async function discordStartLoop(id: string, fileUrl: string, gain: number): Promise<void> {
  if (!enabled) return
  discordStopLoop(id)
  try {
    const buffer = await decodeMono48k(fileUrl)
    if (!buffer.length) throw new Error('empty decode')
    voices.set(`loop-${id}`, {
      buffer,
      cursor: 0,
      gain: Math.min(1, Math.max(0, gain)),
      loop: true,
      id: `loop-${id}`,
    })
    ensurePump()
  } catch (err) {
    console.error('discord tap loop failed', fileUrl, err)
  }
}

export function discordSetLoopGain(id: string, gain: number): void {
  const voice = voices.get(`loop-${id}`)
  if (!voice) return
  voice.gain = Math.min(1, Math.max(0, gain))
}

export function discordStopLoop(id: string): void {
  voices.delete(`loop-${id}`)
}

export function discordStopAllLoops(): void {
  for (const key of [...voices.keys()]) {
    if (key.startsWith('loop-')) voices.delete(key)
  }
}
