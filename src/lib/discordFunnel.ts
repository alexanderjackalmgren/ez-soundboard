/**
 * Captures a local audio input (e.g. VB-Cable Output) and feeds the Discord mix.
 * Point any app at that virtual cable’s playback device to funnel it into Discord.
 */

import {
  discordFunnelPush,
  setDiscordFunnelActive,
  setDiscordFunnelGain,
} from './discordTap'

export interface FunnelDevice {
  deviceId: string
  label: string
}

let stream: MediaStream | null = null
let ctx: AudioContext | null = null
let source: MediaStreamAudioSourceNode | null = null
let processor: ScriptProcessorNode | null = null
let running = false
let desiredDeviceId = ''
let desiredGain = 1
let desiredEnabled = false
/** Only capture while Discord tap is live (in voice, unmuted). */
let discordStreaming = false

export async function listFunnelDevices(): Promise<FunnelDevice[]> {
  if (!navigator.mediaDevices?.enumerateDevices) return []
  try {
    // Unlock labels
    try {
      const warm = await navigator.mediaDevices.getUserMedia({ audio: true })
      warm.getTracks().forEach((t) => t.stop())
    } catch {
      // labels may stay generic
    }
    const devices = await navigator.mediaDevices.enumerateDevices()
    return devices
      .filter((d) => d.kind === 'audioinput')
      .map((d, i) => ({
        deviceId: d.deviceId,
        label: d.label || `Input ${i + 1}`,
      }))
  } catch {
    return []
  }
}

export function getFunnelState() {
  return {
    enabled: desiredEnabled,
    deviceId: desiredDeviceId,
    gain: desiredGain,
    running,
  }
}

export async function configureDiscordFunnel(opts: {
  enabled: boolean
  deviceId: string | null | undefined
  gain?: number
}): Promise<{ ok: boolean; error?: string }> {
  const prevEnabled = desiredEnabled
  const prevDevice = desiredDeviceId
  desiredEnabled = Boolean(opts.enabled)
  desiredDeviceId = typeof opts.deviceId === 'string' ? opts.deviceId : ''
  if (typeof opts.gain === 'number') {
    desiredGain = Math.min(2, Math.max(0, opts.gain))
  }
  setDiscordFunnelGain(desiredGain)

  const shouldRun = desiredEnabled && Boolean(desiredDeviceId) && discordStreaming
  if (!shouldRun) {
    await stopFunnelCapture()
    return { ok: true }
  }

  // Volume-only updates: keep the open capture session
  if (running && prevEnabled === desiredEnabled && prevDevice === desiredDeviceId) {
    return { ok: true }
  }

  return startFunnelCapture()
}

async function startFunnelCapture(): Promise<{ ok: boolean; error?: string }> {
  await stopFunnelCapture()
  if (!desiredEnabled || !desiredDeviceId) return { ok: true }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        deviceId: { exact: desiredDeviceId },
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
      },
      video: false,
    })

    ctx = new AudioContext({ sampleRate: 48000 })
    if (ctx.state === 'suspended') await ctx.resume()
    source = ctx.createMediaStreamSource(stream)
    const srcRate = ctx.sampleRate || 48000
    // 4096 samples ≈ 85ms @ 48k — acceptable latency for music/SFX funnel
    processor = ctx.createScriptProcessor(4096, 1, 1)
    processor.onaudioprocess = (event) => {
      if (!running) return
      const input = event.inputBuffer.getChannelData(0)
      if (srcRate === 48000) {
        discordFunnelPush(input)
        return
      }
      // Linear resample to Discord’s 48 kHz
      const outLen = Math.max(1, Math.round((input.length * 48000) / srcRate))
      const resampled = new Float32Array(outLen)
      const ratio = srcRate / 48000
      for (let i = 0; i < outLen; i++) {
        const srcPos = i * ratio
        const i0 = Math.floor(srcPos)
        const i1 = Math.min(input.length - 1, i0 + 1)
        const frac = srcPos - i0
        resampled[i] = (input[i0] ?? 0) * (1 - frac) + (input[i1] ?? 0) * frac
      }
      discordFunnelPush(resampled)
    }
    source.connect(processor)
    // Keep the processor alive without audible local monitoring
    const mute = ctx.createGain()
    mute.gain.value = 0
    processor.connect(mute)
    mute.connect(ctx.destination)

    setDiscordFunnelGain(desiredGain)
    setDiscordFunnelActive(true)
    running = true
    return { ok: true }
  } catch (err) {
    await stopFunnelCapture()
    const message = err instanceof Error ? err.message : String(err)
    return { ok: false, error: message }
  }
}

export async function stopFunnelCapture(): Promise<void> {
  running = false
  setDiscordFunnelActive(false)
  try {
    processor?.disconnect()
  } catch {
    // ignore
  }
  try {
    source?.disconnect()
  } catch {
    // ignore
  }
  processor = null
  source = null
  if (ctx) {
    try {
      await ctx.close()
    } catch {
      // ignore
    }
  }
  ctx = null
  if (stream) {
    for (const track of stream.getTracks()) track.stop()
  }
  stream = null
}

/** Keep funnel aligned with Discord voice streaming. */
export async function syncFunnelWithDiscord(streaming: boolean): Promise<void> {
  discordStreaming = streaming
  if (!streaming) {
    await stopFunnelCapture()
    return
  }
  if (desiredEnabled && desiredDeviceId) {
    await startFunnelCapture()
  }
}
