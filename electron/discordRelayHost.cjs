/**
 * Local Discord relay manager.
 * Spawns discord-relay bound to 127.0.0.1 only — no LAN/WAN listen.
 */
const { spawn } = require('child_process')
const crypto = require('crypto')
const fs = require('fs')
const path = require('path')
const { app } = require('electron')
const {
  assertEncryption,
  readSealedFile,
  resolveSecretPath,
  writeSealedFile,
} = require('./secretStore.cjs')

const RELAY_HOST = '127.0.0.1'
const RELAY_PORT = 8787
const RELAY_URL = `http://${RELAY_HOST}:${RELAY_PORT}`
const REDIRECT_URI = `${RELAY_URL}/oauth/callback`
const PORTAL_URL = 'https://discord.com/developers/applications'

/** @typedef {'stopped' | 'starting' | 'running' | 'error'} RelayRunState */

/**
 * @typedef {object} RelayHostStatus
 * @property {RelayRunState} state
 * @property {boolean} configured
 * @property {string | null} clientId
 * @property {string} redirectUri
 * @property {string} portalUrl
 * @property {string} relayUrl
 * @property {string} boundHost
 * @property {number} port
 * @property {string | null} errorMessage
 * @property {string | null} lastLogLine
 */

/** @type {import('child_process').ChildProcess | null} */
let child = null
/** @type {RelayRunState} */
let runState = 'stopped'
/** @type {string | null} */
let errorMessage = null
/** @type {string | null} */
let lastLogLine = null
/** @type {(payload: RelayHostStatus) => void} */
let emitStatus = () => {}
/** @type {string} */
let userDataPath = ''

function credsPath() {
  return resolveSecretPath(userDataPath, 'relay-creds', ['discord-relay-creds.bin'])
}

function relayRoot() {
  if (app.isPackaged) {
    return path.join(process.resourcesPath, 'discord-relay')
  }
  return path.join(__dirname, '..', 'discord-relay')
}

function relayEntry() {
  return path.join(relayRoot(), 'src', 'index.js')
}

/** Packaged Node shipped next to the relay (resources/nodejs/node.exe). */
function resolveBundledNode() {
  if (!app.isPackaged) return null
  const bundled = path.join(process.resourcesPath, 'nodejs', 'node.exe')
  return fs.existsSync(bundled) ? bundled : null
}

/** Absolute path to system Node, or null if unavailable. */
function resolveSystemNode() {
  const fromNpm = process.env.npm_node_execpath
  if (fromNpm && fs.existsSync(fromNpm)) return fromNpm

  try {
    const { execSync } = require('child_process')
    const cmd = process.platform === 'win32' ? 'where.exe node' : 'command -v node'
    const out = execSync(cmd, { encoding: 'utf8', windowsHide: true }).trim()
    const first = out.split(/\r?\n/).map((s) => s.trim()).find(Boolean)
    if (first && fs.existsSync(first)) return first
  } catch {
    // not on PATH
  }

  const fallbacks =
    process.platform === 'win32'
      ? [
          path.join(process.env.ProgramFiles || 'C:\\Program Files', 'nodejs', 'node.exe'),
          path.join(process.env['ProgramFiles(x86)'] || 'C:\\Program Files (x86)', 'nodejs', 'node.exe'),
        ]
      : ['/usr/local/bin/node', '/usr/bin/node']
  for (const candidate of fallbacks) {
    if (fs.existsSync(candidate)) return candidate
  }
  return null
}

/**
 * Node binary used to run the relay.
 * Packaged builds must use the bundled runtime (clean Opus). Never fall back to
 * ELECTRON_RUN_AS_NODE when packaged — that reintroduces bitcrush.
 */
function resolveRelayNode() {
  const bundled = resolveBundledNode()
  if (bundled) return { bin: bundled, kind: 'bundled' }
  if (app.isPackaged) {
    return {
      bin: null,
      kind: 'missing',
      error:
        'Bundled Node runtime is missing from the install (resources/nodejs/node.exe). Reinstall or rebuild the app.',
    }
  }
  const system = resolveSystemNode()
  if (system) return { bin: system, kind: 'system' }
  return {
    bin: null,
    kind: 'missing',
    error: 'Node.js was not found on PATH. Install Node 20+ for Discord relay in development.',
  }
}

/**
 * @returns {{ botToken: string, clientId: string, clientSecret: string, sessionSecret: string } | null}
 */
function loadCreds() {
  try {
    const file = credsPath()
    const text = readSealedFile(file)
    if (!text) return null
    const parsed = JSON.parse(text)
    if (
      !parsed ||
      typeof parsed.botToken !== 'string' ||
      typeof parsed.clientId !== 'string' ||
      typeof parsed.clientSecret !== 'string'
    ) {
      return null
    }
    return {
      botToken: parsed.botToken,
      clientId: parsed.clientId,
      clientSecret: parsed.clientSecret,
      sessionSecret:
        typeof parsed.sessionSecret === 'string' && parsed.sessionSecret
          ? parsed.sessionSecret
          : crypto.randomBytes(32).toString('hex'),
    }
  } catch {
    return null
  }
}

/**
 * @param {{ botToken: string, clientId: string, clientSecret: string, sessionSecret?: string }} creds
 */
function saveCreds(creds) {
  assertEncryption()
  const payload = JSON.stringify({
    botToken: creds.botToken.trim(),
    clientId: creds.clientId.trim(),
    clientSecret: creds.clientSecret.trim(),
    sessionSecret:
      (creds.sessionSecret && String(creds.sessionSecret).trim()) ||
      crypto.randomBytes(32).toString('hex'),
  })
  writeSealedFile(credsPath(), payload)
}

function clearCreds() {
  const files = [credsPath(), path.join(userDataPath, 'discord-relay-creds.bin')]
  for (const file of files) {
    try {
      if (fs.existsSync(file)) fs.unlinkSync(file)
    } catch {
      // ignore
    }
  }
}

function getStatus() {
  const creds = loadCreds()
  /** @type {RelayHostStatus} */
  const status = {
    state: runState,
    configured: Boolean(creds),
    clientId: creds?.clientId || null,
    redirectUri: REDIRECT_URI,
    portalUrl: PORTAL_URL,
    relayUrl: RELAY_URL,
    boundHost: RELAY_HOST,
    port: RELAY_PORT,
    errorMessage,
    lastLogLine,
  }
  return status
}

function publish() {
  emitStatus(getStatus())
}

function appendLog(line) {
  const trimmed = String(line || '').trim()
  if (!trimmed) return
  lastLogLine = trimmed.slice(0, 400)
  if (/missing env|fatal|Error|EADDRINUSE/i.test(trimmed)) {
    errorMessage = lastLogLine
  }
  publish()
}

async function waitForHealth(timeoutMs = 20000) {
  const started = Date.now()
  while (Date.now() - started < timeoutMs) {
    if (!child || child.exitCode != null) {
      throw new Error(errorMessage || 'Relay process exited before becoming ready')
    }
    try {
      const res = await fetch(`${RELAY_URL}/health`)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 250))
  }
  throw new Error('Relay did not become ready in time')
}

async function stopRelay() {
  const proc = child
  child = null
  if (!proc) {
    runState = 'stopped'
    publish()
    return getStatus()
  }

  await new Promise((resolve) => {
    const done = () => resolve()
    const timer = setTimeout(() => {
      try {
        proc.kill('SIGKILL')
      } catch {
        // ignore
      }
      done()
    }, 4000)
    proc.once('exit', () => {
      clearTimeout(timer)
      done()
    })
    try {
      proc.kill('SIGTERM')
    } catch {
      clearTimeout(timer)
      done()
    }
  })

  runState = 'stopped'
  errorMessage = null
  publish()
  return getStatus()
}

async function startRelay() {
  const creds = loadCreds()
  if (!creds) {
    runState = 'error'
    errorMessage = 'Discord bot credentials are not configured yet.'
    publish()
    return getStatus()
  }

  const entry = relayEntry()
  if (!fs.existsSync(entry)) {
    runState = 'error'
    errorMessage = `Relay entry not found at ${entry}`
    publish()
    return getStatus()
  }

  if (child && child.exitCode == null) {
    if (runState === 'running') return getStatus()
    await stopRelay()
  }

  runState = 'starting'
  errorMessage = null
  lastLogLine = null
  publish()

  // Prefer bundled Node (packaged) or system Node (dev). Never ELECTRON_RUN_AS_NODE
  // when packaged — Electron ABI / opusscript fallback bitcrushes Discord audio.
  const nodeChoice = resolveRelayNode()
  if (!nodeChoice.bin) {
    runState = 'error'
    errorMessage = nodeChoice.error || 'Node.js runtime unavailable for Discord relay'
    appendLog(`[relay-host] ${errorMessage}`)
    publish()
    return getStatus()
  }
  const env = {
    ...process.env,
    EZ_RELAY_CREDS_STDIN: '1',
    HOST: RELAY_HOST,
    PORT: String(RELAY_PORT),
    PUBLIC_URL: RELAY_URL,
  }
  delete env.ELECTRON_RUN_AS_NODE
  delete env.DISCORD_BOT_TOKEN
  delete env.DISCORD_CLIENT_ID
  delete env.DISCORD_CLIENT_SECRET
  delete env.SESSION_SECRET
  appendLog(`[relay-host] spawning ${nodeChoice.kind} node: ${nodeChoice.bin}`)

  try {
    child = spawn(nodeChoice.bin, [entry], {
      cwd: relayRoot(),
      env,
      stdio: ['pipe', 'pipe', 'pipe'],
      windowsHide: true,
      shell: false,
    })
    const payload =
      JSON.stringify({
        DISCORD_BOT_TOKEN: creds.botToken,
        DISCORD_CLIENT_ID: creds.clientId,
        DISCORD_CLIENT_SECRET: creds.clientSecret,
        SESSION_SECRET: creds.sessionSecret,
        DISCORD_INVITE_PERMISSIONS: '3145728',
      }) + '\n'
    child.stdin?.write(payload)
    child.stdin?.end()
  } catch (err) {
    runState = 'error'
    errorMessage = err instanceof Error ? err.message : String(err)
    child = null
    publish()
    return getStatus()
  }

  child.stdout?.on('data', (buf) => {
    String(buf)
      .split(/\r?\n/)
      .forEach((line) => appendLog(line))
  })
  child.stderr?.on('data', (buf) => {
    String(buf)
      .split(/\r?\n/)
      .forEach((line) => appendLog(line))
  })
  child.on('error', (err) => {
    runState = 'error'
    errorMessage = err.message
    child = null
    publish()
  })
  child.on('exit', (code, signal) => {
    if (child === null) return
    child = null
    if (runState === 'starting' || runState === 'running') {
      runState = 'error'
      errorMessage =
        errorMessage ||
        `Relay exited unexpectedly (code ${code ?? 'null'}, signal ${signal ?? 'null'})`
    } else {
      runState = 'stopped'
    }
    publish()
  })

  try {
    await waitForHealth()
    runState = 'running'
    errorMessage = null
    publish()
  } catch (err) {
    await stopRelay()
    runState = 'error'
    errorMessage = err instanceof Error ? err.message : String(err)
    publish()
  }

  return getStatus()
}

/**
 * @param {{
 *   userDataPath: string
 *   onStatus: (payload: RelayHostStatus) => void
 * }} opts
 */
function createDiscordRelayHost(opts) {
  userDataPath = opts.userDataPath
  emitStatus = opts.onStatus || (() => {})

  return {
    getStatus,
    getRelayUrl: () => RELAY_URL,
    /**
     * @param {{ botToken: string, clientId: string, clientSecret: string }} input
     */
    async saveAndStart(input) {
      const existing = loadCreds()
      const clientId = String(input?.clientId || '').trim() || existing?.clientId || ''
      const clientSecret =
        String(input?.clientSecret || '').trim() || existing?.clientSecret || ''
      const botToken = String(input?.botToken || '').trim() || existing?.botToken || ''
      if (!clientId || !clientSecret || !botToken) {
        runState = 'error'
        errorMessage = 'Client ID, Client Secret, and Bot Token are required.'
        publish()
        return getStatus()
      }
      try {
        saveCreds({
          botToken,
          clientId,
          clientSecret,
          sessionSecret: existing?.sessionSecret,
        })
      } catch (err) {
        runState = 'error'
        errorMessage = err instanceof Error ? err.message : String(err)
        publish()
        return getStatus()
      }
      return startRelay()
    },
    async clearAndStop() {
      await stopRelay()
      clearCreds()
      runState = 'stopped'
      errorMessage = null
      publish()
      return getStatus()
    },
    start: startRelay,
    stop: stopRelay,
    async restore() {
      if (!loadCreds()) {
        publish()
        return getStatus()
      }
      return startRelay()
    },
    async dispose() {
      await stopRelay()
    },
  }
}

module.exports = {
  createDiscordRelayHost,
  RELAY_URL,
  REDIRECT_URI,
  RELAY_HOST,
  RELAY_PORT,
}
