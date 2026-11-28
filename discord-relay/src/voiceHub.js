import {
  AudioPlayerStatus,
  createAudioPlayer,
  createAudioResource,
  entersState,
  NoSubscriberBehavior,
  StreamType,
  VoiceConnectionStatus,
  joinVoiceChannel,
} from '@discordjs/voice'
import { DiscordPcmBus } from './opusBridge.js'

/**
 * @typedef {{
 *   userId: string,
 *   username: string,
 *   guildId: string,
 *   channelId: string,
 *   connection: import('@discordjs/voice').VoiceConnection,
 *   player: import('@discordjs/voice').AudioPlayer,
 *   pcmBus: DiscordPcmBus,
 *   ws: import('ws').WebSocket | null,
 *   muted: boolean,
 *   lastAudioAt: number,
 *   keepalive: NodeJS.Timeout | null,
 *   leaveGrace: NodeJS.Timeout | null,
 * }} GuildLock
 */

/** @type {Map<string, GuildLock>} */
const locks = new Map()

export function cancelLeaveGrace(guildId) {
  const lock = locks.get(guildId)
  if (!lock?.leaveGrace) return
  clearTimeout(lock.leaveGrace)
  lock.leaveGrace = null
}

/**
 * @param {string} guildId
 * @param {string} userId
 * @param {import('ws').WebSocket} ws
 * @param {number} ms
 */
export function scheduleLeaveGrace(guildId, userId, ws, ms = 60_000) {
  const lock = locks.get(guildId)
  if (!lock || lock.userId !== userId || lock.ws !== ws) return
  cancelLeaveGrace(guildId)
  lock.leaveGrace = setTimeout(() => {
    const current = locks.get(guildId)
    if (current && current.userId === userId && current.ws === ws) {
      void releaseLock(guildId, userId, true)
    }
  }, ms)
  lock.leaveGrace.unref?.()
}

function attachPlayer(lock) {
  // Live stereo PCM — @discordjs/voice encodes Opus (48k / 2ch Raw).
  // Pre-encoding with StreamType.Opus is fragile under Electron ABI / opusscript.
  const resource = createAudioResource(lock.pcmBus.stream, {
    inputType: StreamType.Raw,
    silencePaddingFrames: 0,
  })
  try {
    resource.encoder?.setBitrate(128_000)
  } catch {
    // encoder may be absent until pipeline starts
  }
  lock.player.play(resource)
}

/**
 * @param {import('discord.js').Client} client
 * @param {{ guildId: string, channelId: string, userId: string, username: string, ws: import('ws').WebSocket, force?: boolean }} opts
 */
export async function acquireLock(client, opts) {
  const existing = locks.get(opts.guildId)
  if (existing && existing.userId !== opts.userId && !opts.force) {
    return {
      ok: false,
      code: 'locked',
      controller: { userId: existing.userId, username: existing.username },
    }
  }

  if (existing) {
    await releaseLock(opts.guildId, existing.userId, true)
  }

  const guild = await client.guilds.fetch(opts.guildId).catch(() => null)
  if (!guild) return { ok: false, code: 'guild_missing' }

  const channel = await guild.channels.fetch(opts.channelId).catch(() => null)
  if (!channel || !channel.isVoiceBased()) return { ok: false, code: 'channel_missing' }

  const me = guild.members.me ?? (await guild.members.fetchMe().catch(() => null))
  if (me) {
    const perms = channel.permissionsFor(me)
    if (!perms?.has('Connect') || !perms?.has('Speak')) {
      return { ok: false, code: 'missing_permissions' }
    }
  }

  const connection = joinVoiceChannel({
    channelId: channel.id,
    guildId: guild.id,
    adapterCreator: guild.voiceAdapterCreator,
    // Not self-deafened so the bot shows as a normal speaker (can still transmit either way).
    selfDeaf: false,
    selfMute: false,
  })

  try {
    await entersState(connection, VoiceConnectionStatus.Ready, 20_000)
  } catch {
    connection.destroy()
    return { ok: false, code: 'join_failed' }
  }

  const player = createAudioPlayer({
    behaviors: {
      noSubscriber: NoSubscriberBehavior.Play,
      // Live mix can jitter; default (~5) stops the player and sounds like bitcrush.
      maxMissedFrames: 100,
    },
  })
  connection.subscribe(player)

  /** @type {GuildLock} */
  const lock = {
    userId: opts.userId,
    username: opts.username,
    guildId: opts.guildId,
    channelId: opts.channelId,
    connection,
    player,
    pcmBus: /** @type {DiscordPcmBus} */ (/** @type {unknown} */ (null)),
    ws: opts.ws,
    muted: false,
    lastAudioAt: Date.now(),
    keepalive: null,
    leaveGrace: null,
  }

  const makeBus = () =>
    new DiscordPcmBus({
      // Wait for ~200ms jitter prebuffer before play — avoids empty-stream underrun.
      onReady: () => {
        if (!locks.has(opts.guildId) || locks.get(opts.guildId) !== lock) return
        attachPlayer(lock)
      },
    })

  lock.pcmBus = makeBus()
  locks.set(opts.guildId, lock)
  // Do NOT attachPlayer yet — empty Raw stream underruns and bitcrushes.
  // Do NOT push idle silence — Discord treats it as "speaking" and flickers.

  player.on('error', (err) => {
    console.warn('[voice] player error', err.message)
    if (!locks.has(opts.guildId) || locks.get(opts.guildId) !== lock) return
    try {
      lock.pcmBus.destroy()
      lock.pcmBus = makeBus()
    } catch (e) {
      console.warn('[voice] reattach failed', e.message)
    }
  })

  connection.on(VoiceConnectionStatus.Disconnected, async () => {
    try {
      await Promise.race([
        entersState(connection, VoiceConnectionStatus.Signalling, 5_000),
        entersState(connection, VoiceConnectionStatus.Connecting, 5_000),
      ])
    } catch {
      await releaseLock(opts.guildId, opts.userId, true)
    }
  })

  return {
    ok: true,
    guildId: opts.guildId,
    channelId: opts.channelId,
    channelName: channel.name,
    guildName: guild.name,
  }
}

export async function releaseLock(guildId, userId, force = false) {
  const lock = locks.get(guildId)
  if (!lock) return { ok: true }
  if (!force && lock.userId !== userId) return { ok: false, code: 'not_controller' }

  locks.delete(guildId)
  if (lock.keepalive) clearInterval(lock.keepalive)
  if (lock.leaveGrace) clearTimeout(lock.leaveGrace)
  try {
    lock.pcmBus.endStream()
    lock.pcmBus.destroy()
  } catch {
    // ignore
  }
  try {
    lock.player.stop(true)
  } catch {
    // ignore
  }
  try {
    lock.connection.destroy()
  } catch {
    // ignore
  }
  if (lock.ws && lock.ws.readyState === 1) {
    try {
      lock.ws.send(JSON.stringify({ type: 'left', guildId }))
    } catch {
      // ignore
    }
  }
  return { ok: true }
}

export function getLock(guildId) {
  return locks.get(guildId) || null
}

export function setMuted(guildId, userId, muted) {
  const lock = locks.get(guildId)
  if (!lock || lock.userId !== userId) return { ok: false, code: 'not_controller' }
  lock.muted = Boolean(muted)
  return { ok: true, muted: lock.muted }
}

export function pushPcm(guildId, userId, pcmBuffer) {
  const lock = locks.get(guildId)
  if (!lock || lock.userId !== userId) return false
  if (lock.muted) return true
  if (!Buffer.isBuffer(pcmBuffer) || pcmBuffer.length === 0) return true
  lock.lastAudioAt = Date.now()
  // Natural end / underrun leaves Idle. Rebuild the bus; onReady reattaches
  // once the jitter prebuffer fills again.
  if (lock.player.state.status === AudioPlayerStatus.Idle && lock.pcmBus.readyFired) {
    try {
      lock.pcmBus.destroy()
      lock.pcmBus = new DiscordPcmBus({
        onReady: () => {
          if (locks.get(guildId) !== lock) return
          attachPlayer(lock)
        },
      })
    } catch (e) {
      console.warn('[voice] resume after idle failed', e.message)
    }
  }
  lock.pcmBus.pushPcm(pcmBuffer)
  return true
}

export function bindWs(guildId, userId, ws) {
  const lock = locks.get(guildId)
  if (!lock || lock.userId !== userId) return false
  cancelLeaveGrace(guildId)
  lock.ws = ws
  return true
}

export function findUserVoiceChannel(client, userId) {
  for (const guild of client.guilds.cache.values()) {
    const state = guild.voiceStates.cache.get(userId)
    if (state?.channelId) {
      return { guildId: guild.id, channelId: state.channelId }
    }
  }
  return null
}

export function listLocks() {
  return [...locks.values()].map((lock) => ({
    guildId: lock.guildId,
    channelId: lock.channelId,
    userId: lock.userId,
    username: lock.username,
    muted: lock.muted,
  }))
}
