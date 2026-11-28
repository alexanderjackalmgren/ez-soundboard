import { PassThrough } from 'node:stream'

/** 20ms stereo s16le @ 48 kHz */
const STEREO_FRAME_BYTES = 960 * 2 * 2

/**
 * Upmix mono s16le → interleaved stereo s16le.
 * StreamType.Raw expects 48 kHz / 2ch / s16le — mono-as-stereo = bitcrush.
 */
export function monoToStereoS16le(mono) {
  const samples = Math.floor(mono.length / 2)
  const out = Buffer.allocUnsafe(samples * 4)
  for (let i = 0; i < samples; i++) {
    const b0 = mono[i * 2]
    const b1 = mono[i * 2 + 1]
    const o = i * 4
    out[o] = b0
    out[o + 1] = b1
    out[o + 2] = b0
    out[o + 3] = b1
  }
  return out
}

/**
 * Live Discord PCM bus with a start prebuffer (Lavalink-style).
 *
 * Electron/WS delivery jitters; @discordjs/voice needs Opus every 20ms.
 * We hold ~200ms of stereo frames, flush them into the PassThrough so the
 * prism encoder has a head start, then write subsequent frames immediately.
 * AudioPlayer's own clock drains the encoder — no second setInterval here.
 */
export class DiscordPcmBus {
  /**
   * @param {{ onReady?: () => void }} [opts]
   *   onReady — fired once when the prebuffer is flushed (attach AudioPlayer then)
   */
  constructor(opts = {}) {
    this.pcm = new PassThrough({ highWaterMark: STEREO_FRAME_BYTES * 100 })
    /** @type {Buffer[]} */
    this.queue = []
    this.maxQueue = 50 // ~1s cap before start
    this.prebuffer = 10 // ~200ms
    this.started = false
    this.readyFired = false
    this.onReady = typeof opts.onReady === 'function' ? opts.onReady : null
    this.ended = false
  }

  get stream() {
    return this.pcm
  }

  /** @param {Buffer} chunk mono s16le PCM */
  pushPcm(chunk) {
    if (this.ended || !chunk?.length) return
    const stereo = monoToStereoS16le(chunk)

    if (this.started) {
      // Live path: write straight through (AudioPlayer paces Opus reads).
      if (!this.pcm.write(stereo)) {
        // Backpressure — drop is better than multi-second lag.
      }
      return
    }

    let offset = 0
    while (offset + STEREO_FRAME_BYTES <= stereo.length) {
      if (this.queue.length >= this.maxQueue) this.queue.shift()
      this.queue.push(Buffer.from(stereo.subarray(offset, offset + STEREO_FRAME_BYTES)))
      offset += STEREO_FRAME_BYTES
    }

    if (this.queue.length >= this.prebuffer) {
      // Flush head-start into the stream BEFORE attaching the player.
      while (this.queue.length) {
        this.pcm.write(this.queue.shift())
      }
      this.started = true
      if (!this.readyFired) {
        this.readyFired = true
        try {
          this.onReady?.()
        } catch (err) {
          console.warn('[pcm] onReady failed', err.message)
        }
      }
    }
  }

  endStream() {
    if (this.ended) return
    this.ended = true
    try {
      this.pcm.end()
    } catch {
      // ignore
    }
  }

  destroy() {
    this.ended = true
    this.queue.length = 0
    try {
      this.pcm.destroy()
    } catch {
      // ignore
    }
  }
}
