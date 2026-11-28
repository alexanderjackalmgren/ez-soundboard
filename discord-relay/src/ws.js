import { WebSocketServer } from 'ws'
import { parseAppToken } from './sessions.js'
import { getClient } from './bot.js'
import {
  acquireLock,
  bindWs,
  cancelLeaveGrace,
  findUserVoiceChannel,
  getLock,
  pushPcm,
  releaseLock,
  scheduleLeaveGrace,
  setMuted,
} from './voiceHub.js'

/**
 * @param {import('http').Server} server
 */
export function attachWebSocketServer(server) {
  const wss = new WebSocketServer({ server, path: '/ws' })

  wss.on('connection', (ws, req) => {
    const url = new URL(req.url || '', 'http://localhost')
    const token = url.searchParams.get('token') || ''
    const session = parseAppToken(token)
    if (!session) {
      ws.close(4401, 'unauthorized')
      return
    }

    /** @type {{ guildId: string | null }} */
    const state = { guildId: null }

    ws.send(
      JSON.stringify({
        type: 'hello',
        userId: session.userId,
        username: session.username,
      }),
    )

    ws.on('message', async (data, isBinary) => {
      try {
        if (isBinary) {
          if (!state.guildId) return
          const buf = Buffer.isBuffer(data) ? data : Buffer.from(data)
          pushPcm(state.guildId, session.userId, buf)
          return
        }

        const text = Buffer.isBuffer(data) ? data.toString('utf8') : String(data)
        const msg = JSON.parse(text)
        await handleControl(ws, session, state, msg)
      } catch (err) {
        console.warn('[ws] message error', err.message)
        ws.send(JSON.stringify({ type: 'error', code: 'bad_message', message: err.message }))
      }
    })

    ws.on('close', () => {
      // Keep the bot in VC briefly so a transient WS blip does not kick it.
      if (!state.guildId) return
      scheduleLeaveGrace(state.guildId, session.userId, ws, 60_000)
    })
  })

  return wss
}

async function handleControl(ws, session, state, msg) {
  const client = getClient()
  if (!client?.isReady()) {
    ws.send(JSON.stringify({ type: 'error', code: 'bot_not_ready' }))
    return
  }

  if (msg.type === 'ping') {
    ws.send(JSON.stringify({ type: 'pong', t: Date.now() }))
    return
  }

  if (msg.type === 'status') {
    const lock = state.guildId ? getLock(state.guildId) : null
    ws.send(
      JSON.stringify({
        type: 'status',
        connected: Boolean(lock && lock.userId === session.userId),
        guildId: lock?.guildId || null,
        channelId: lock?.channelId || null,
        muted: lock?.muted || false,
        controller: lock
          ? { userId: lock.userId, username: lock.username }
          : null,
      }),
    )
    return
  }

  if (msg.type === 'join') {
    let guildId = typeof msg.guildId === 'string' ? msg.guildId : null
    let channelId = typeof msg.channelId === 'string' ? msg.channelId : null
    const force = Boolean(msg.force)

    if (!guildId || !channelId) {
      const found = findUserVoiceChannel(client, session.userId)
      if (!found) {
        ws.send(JSON.stringify({ type: 'error', code: 'not_in_voice' }))
        return
      }
      guildId = found.guildId
      channelId = found.channelId
    }

    const result = await acquireLock(client, {
      guildId,
      channelId,
      userId: session.userId,
      username: session.username,
      ws,
      force,
    })

    if (!result.ok) {
      ws.send(JSON.stringify({ type: 'error', ...result }))
      return
    }

    state.guildId = result.guildId
    cancelLeaveGrace(result.guildId)
    bindWs(result.guildId, session.userId, ws)
    ws.send(JSON.stringify({ type: 'joined', ...result }))
    return
  }

  if (msg.type === 'leave') {
    if (!state.guildId) {
      ws.send(JSON.stringify({ type: 'left' }))
      return
    }
    cancelLeaveGrace(state.guildId)
    await releaseLock(state.guildId, session.userId, false)
    state.guildId = null
    ws.send(JSON.stringify({ type: 'left' }))
    return
  }

  if (msg.type === 'mute') {
    if (!state.guildId) {
      ws.send(JSON.stringify({ type: 'error', code: 'not_connected' }))
      return
    }
    const result = setMuted(state.guildId, session.userId, Boolean(msg.muted))
    ws.send(JSON.stringify({ type: 'muted', ...result }))
    return
  }

  ws.send(JSON.stringify({ type: 'error', code: 'unknown_type' }))
}
