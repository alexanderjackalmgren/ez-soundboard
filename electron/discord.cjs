const http = require('http')
const { URL } = require('url')
const fs = require('fs')
const path = require('path')
const { BrowserWindow } = require('electron')
const {
  assertEncryption,
  readSealedFile,
  resolveSecretPath,
  writeSealedFile,
} = require('./secretStore.cjs')

/** Overridden by the managed local relay host (loopback). */
let DEFAULT_RELAY = process.env.EZ_DISCORD_RELAY_URL || 'http://127.0.0.1:8787'

/** @type {import('ws').WebSocket | null} */
let ws = null
/** @type {string | null} */
let sessionToken = null
/** @type {ReturnType<typeof setInterval> | null} */
let pingTimer = null

/**
 * Do NOT pace PCM with setInterval here.
 * Windows timer jitter + Discord's own 20ms AudioPlayer clock = underruns
 * that sound like bitcrush/stutter. Forward frames immediately; the relay
 * holds a jitter buffer and paces into @discordjs/voice.
 */
const PCM_FRAME_BYTES = 960 * 2 // mono 20ms
/** Drop oldest when the socket is backed up (~300ms). */
const WS_BACKLOG_MAX = 15
/** @type {Buffer[]} */
const pendingTail = [] // incomplete frame carry (should stay empty)

/** @type {(payload: object) => void} */
let emitStatus = () => {}

function flushPendingIncomplete() {
  pendingTail.length = 0
}

function sendPcmNow(frame) {
  if (!ws || ws.readyState !== 1) return
  if (status.state !== 'in_voice' || status.muted) return
  // If the socket is backed up, drop oldest buffered sends by skipping write
  // when bufferedAmount is huge — avoids multi-second latency pileup.
  if (typeof ws.bufferedAmount === 'number' && ws.bufferedAmount > PCM_FRAME_BYTES * WS_BACKLOG_MAX) {
    return
  }
  try {
    ws.send(frame)
  } catch {
    // ignore
  }
}

function enqueuePcm(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) return false
  if (status.state !== 'in_voice' || status.muted) return true

  let data = buffer
  if (pendingTail.length) {
    data = Buffer.concat([pendingTail[0], buffer])
    pendingTail.length = 0
  }

  let offset = 0
  while (offset + PCM_FRAME_BYTES <= data.length) {
    sendPcmNow(Buffer.from(data.subarray(offset, offset + PCM_FRAME_BYTES)))
    offset += PCM_FRAME_BYTES
  }
  if (offset < data.length) {
    pendingTail[0] = Buffer.from(data.subarray(offset))
  }
  return true
}

const status = {
  state: 'disconnected',
  username: null,
  userId: null,
  guildId: null,
  channelId: null,
  channelName: null,
  guildName: null,
  muted: false,
  errorCode: null,
  errorMessage: null,
  inviteUrl: null,
  controller: null,
}

function tokenPath(userDataPath) {
  return resolveSecretPath(userDataPath, 'discord-session', ['discord-session.bin'])
}

function setStatus(patch) {
  Object.assign(status, patch)
  emitStatus({ ...status })
}

function loadToken(userDataPath) {
  try {
    return readSealedFile(tokenPath(userDataPath))
  } catch {
    return null
  }
}

function saveToken(userDataPath, token) {
  const file = tokenPath(userDataPath)
  if (!token) {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file)
    } catch {
      // ignore
    }
    try {
      const legacy = path.join(userDataPath, 'discord-session.bin')
      if (fs.existsSync(legacy)) fs.unlinkSync(legacy)
    } catch {
      // ignore
    }
    return
  }
  assertEncryption()
  writeSealedFile(file, token)
}

async function fetchJson(url, init) {
  const res = await fetch(url, init)
  const text = await res.text()
  let json = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = null
  }
  if (!res.ok) {
    const err = new Error(json?.code || text || `HTTP ${res.status}`)
    err.status = res.status
    err.payload = json
    throw err
  }
  return json
}

function relayBase() {
  return DEFAULT_RELAY.replace(/\/$/, '')
}

function createCallbackServer() {
  return new Promise((resolve, reject) => {
    /** @type {(value: {token:string,username:string|null,userId:string|null}) => void} */
    let onAuth = null
    const authPromise = new Promise((res) => {
      onAuth = res
    })

    const server = http.createServer((req, res) => {
      try {
        const u = new URL(req.url || '', 'http://127.0.0.1')
        if (u.pathname !== '/callback') {
          res.writeHead(404)
          res.end('Not found')
          return
        }
        const token = u.searchParams.get('token') || ''
        const username = u.searchParams.get('username')
        const userId = u.searchParams.get('user_id')
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
        res.end(
          '<!doctype html><title>EZ Soundboard</title><body style="font-family:sans-serif;background:#161616;color:#eee;padding:2rem"><h1>Connected</h1><p>You can close this window and return to EZ Soundboard.</p></body>',
        )
        onAuth({ token, username, userId })
        setTimeout(() => {
          try {
            server.close()
          } catch {
            // ignore
          }
        }, 300)
      } catch (err) {
        reject(err)
      }
    })

    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port
      resolve({ port, authPromise, server })
    })
    server.on('error', reject)
  })
}

function closeWs() {
  if (pingTimer) {
    clearInterval(pingTimer)
    pingTimer = null
  }
  flushPendingIncomplete()
  if (ws) {
    try {
      ws.close()
    } catch {
      // ignore
    }
    ws = null
  }
}

function connectWs() {
  return new Promise((resolve, reject) => {
    if (!sessionToken) {
      reject(new Error('no session'))
      return
    }
    closeWs()
    const base = relayBase().replace(/^http/, 'ws')
    const socketUrl = `${base}/ws?token=${encodeURIComponent(sessionToken)}`
    const WebSocket = require('ws')
    const socket = new WebSocket(socketUrl)
    ws = socket

    const timer = setTimeout(() => {
      reject(new Error('ws timeout'))
      try {
        socket.close()
      } catch {
        // ignore
      }
    }, 15000)

    socket.on('open', () => {
      clearTimeout(timer)
      pingTimer = setInterval(() => {
        if (socket.readyState === 1) socket.send(JSON.stringify({ type: 'ping' }))
      }, 25000)
      resolve()
    })

    socket.on('message', (data, isBinary) => {
      if (isBinary) return
      try {
        const msg = JSON.parse(String(data))
        handleWsMessage(msg)
      } catch {
        // ignore
      }
    })

    socket.on('close', () => {
      if (ws === socket) ws = null
      flushPendingIncomplete()
      if (status.state === 'in_voice' || status.state === 'connected') {
        setStatus({
          state: sessionToken ? 'connected' : 'disconnected',
          guildId: null,
          channelId: null,
          channelName: null,
          guildName: null,
        })
      }
    })

    socket.on('error', (err) => {
      clearTimeout(timer)
      setStatus({ state: 'error', errorCode: 'ws_error', errorMessage: err.message })
      reject(err)
    })
  })
}

/** @type {((msg: object) => void) | null} */
let pendingJoinResolve = null

function handleWsMessage(msg) {
  if (pendingJoinResolve && (msg.type === 'joined' || msg.type === 'error')) {
    pendingJoinResolve(msg)
  }
  if (msg.type === 'hello') {
    setStatus({
      state: status.state === 'in_voice' ? 'in_voice' : 'connected',
      userId: msg.userId || status.userId,
      username: msg.username || status.username,
      errorCode: null,
      errorMessage: null,
    })
    return
  }
  if (msg.type === 'joined') {
    setStatus({
      state: 'in_voice',
      guildId: msg.guildId,
      channelId: msg.channelId,
      channelName: msg.channelName || null,
      guildName: msg.guildName || null,
      errorCode: null,
      errorMessage: null,
      controller: null,
    })
    flushPendingIncomplete()
    return
  }
  if (msg.type === 'left') {
    flushPendingIncomplete()
    setStatus({
      state: sessionToken ? 'connected' : 'disconnected',
      guildId: null,
      channelId: null,
      channelName: null,
      guildName: null,
    })
    return
  }
  if (msg.type === 'muted') {
    setStatus({ muted: Boolean(msg.muted) })
    return
  }
  if (msg.type === 'error') {
    setStatus({
      errorCode: msg.code || 'error',
      errorMessage: msg.message || msg.code || 'Discord error',
      controller: msg.controller || null,
    })
  }
}

function sendJson(payload) {
  if (!ws || ws.readyState !== 1) throw new Error('not connected')
  ws.send(JSON.stringify(payload))
}

function createDiscordBridge({ userDataPath, onStatus }) {
  emitStatus = typeof onStatus === 'function' ? onStatus : () => {}
  sessionToken = loadToken(userDataPath)

  return {
    getStatus: () => ({ ...status }),

    getConfig: async () => {
      try {
        const cfg = await fetchJson(`${relayBase()}/config`)
        setStatus({ inviteUrl: cfg.inviteUrl || null })
        return { relayUrl: relayBase(), ...cfg }
      } catch (err) {
        setStatus({
          state: status.state === 'disconnected' ? 'error' : status.state,
          errorCode: 'relay_unreachable',
          errorMessage: err.message,
        })
        return { relayUrl: relayBase(), inviteUrl: null, error: err.message }
      }
    },

    login: async () => {
      setStatus({ state: 'connecting', errorCode: null, errorMessage: null })
      try {
        await fetchJson(`${relayBase()}/health`)
      } catch (err) {
        setStatus({
          state: 'error',
          errorCode: 'relay_unreachable',
          errorMessage:
            'Local Discord relay is offline. Finish setup under Connect Discord, or click Start relay.',
        })
        throw err
      }

      const { port, authPromise } = await createCallbackServer()
      const appRedirect = `http://127.0.0.1:${port}/callback`
      const loginUrl = `${relayBase()}/oauth/login?app_redirect=${encodeURIComponent(appRedirect)}`

      const authWin = new BrowserWindow({
        width: 520,
        height: 720,
        title: 'Connect Discord',
        autoHideMenuBar: true,
        webPreferences: { nodeIntegration: false, contextIsolation: true },
      })
      void authWin.loadURL(loginUrl)

      const result = await Promise.race([
        authPromise,
        new Promise((_, reject) => {
          authWin.on('closed', () => reject(new Error('login cancelled')))
        }),
      ]).finally(() => {
        if (!authWin.isDestroyed()) authWin.close()
      })

      if (!result?.token) {
        setStatus({ state: 'disconnected', errorCode: 'login_failed', errorMessage: 'No token' })
        throw new Error('login failed')
      }

      sessionToken = result.token
      saveToken(userDataPath, sessionToken)
      setStatus({
        state: 'connected',
        username: result.username || null,
        userId: result.userId || null,
        errorCode: null,
        errorMessage: null,
      })
      await connectWs()
      return { ...status }
    },

    restore: async () => {
      if (!sessionToken) return { ...status }
      setStatus({ state: 'connecting' })
      try {
        const session = await fetchJson(`${relayBase()}/session`, {
          headers: { Authorization: `Bearer ${sessionToken}` },
        })
        setStatus({
          state: 'connected',
          username: session.username,
          userId: session.userId,
          errorCode: null,
          errorMessage: null,
        })
        await connectWs()
      } catch (err) {
        sessionToken = null
        saveToken(userDataPath, null)
        setStatus({
          state: 'disconnected',
          username: null,
          userId: null,
          errorCode: null,
          errorMessage: null,
        })
      }
      return { ...status }
    },

    logout: async () => {
      try {
        if (sessionToken) {
          await fetchJson(`${relayBase()}/session/logout`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${sessionToken}` },
          })
        }
      } catch {
        // ignore
      }
      closeWs()
      sessionToken = null
      saveToken(userDataPath, null)
      setStatus({
        state: 'disconnected',
        username: null,
        userId: null,
        guildId: null,
        channelId: null,
        channelName: null,
        guildName: null,
        muted: false,
        controller: null,
        errorCode: null,
        errorMessage: null,
      })
      return { ...status }
    },

    join: async (force = false) => {
      setStatus({ errorCode: null, errorMessage: null, controller: null })
      const resultPromise = new Promise((resolve) => {
        const finish = (msg) => {
          if (pendingJoinResolve !== finish) return
          pendingJoinResolve = null
          resolve(msg)
        }
        pendingJoinResolve = finish
        setTimeout(() => finish({ type: 'error', code: 'timeout' }), 20000)
      })
      sendJson({ type: 'join', force: Boolean(force) })
      const msg = await resultPromise
      if (msg.type === 'error') {
        setStatus({
          errorCode: msg.code || 'error',
          errorMessage: msg.message || msg.code || 'Join failed',
          controller: msg.controller || null,
        })
      }
      return { ...status }
    },

    leave: async () => {
      sendJson({ type: 'leave' })
      await new Promise((r) => setTimeout(r, 300))
      return { ...status }
    },

    setMuted: async (muted) => {
      sendJson({ type: 'mute', muted: Boolean(muted) })
      setStatus({ muted: Boolean(muted) })
      if (muted) flushPendingIncomplete()
      return { ...status }
    },

    sendPcm: (buffer) => enqueuePcm(buffer),

    isStreaming: () => status.state === 'in_voice' && !status.muted && Boolean(ws),
  }
}

function setRelayUrl(url) {
  if (typeof url === 'string' && url.trim()) {
    DEFAULT_RELAY = url.trim().replace(/\/$/, '')
  }
}

module.exports = { createDiscordBridge, relayBase: () => DEFAULT_RELAY, setRelayUrl }
