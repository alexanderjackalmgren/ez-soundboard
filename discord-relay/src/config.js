import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import readline from 'node:readline'

const root = path.dirname(fileURLToPath(import.meta.url))

function required(name, fallback = '') {
  const value = process.env[name] ?? fallback
  return String(value).trim()
}

/** @type {{
 *   host: string,
 *   port: number,
 *   publicUrl: string,
 *   botToken: string,
 *   clientId: string,
 *   clientSecret: string,
 *   sessionSecret: string,
 *   invitePermissions: string,
 * }} */
export const config = {
  host: '127.0.0.1',
  port: 8787,
  publicUrl: 'http://127.0.0.1:8787',
  botToken: '',
  clientId: '',
  clientSecret: '',
  sessionSecret: '',
  invitePermissions: '3145728',
}

function scrubSecretEnv() {
  for (const key of [
    'DISCORD_BOT_TOKEN',
    'DISCORD_CLIENT_ID',
    'DISCORD_CLIENT_SECRET',
    'SESSION_SECRET',
  ]) {
    if (key in process.env) delete process.env[key]
  }
}

function refreshFromEnv() {
  config.host = required('HOST', '127.0.0.1') || '127.0.0.1'
  config.port = Number(process.env.PORT || 8787)
  config.publicUrl = required('PUBLIC_URL', 'http://127.0.0.1:8787').replace(/\/$/, '')
  config.botToken = required('DISCORD_BOT_TOKEN')
  config.clientId = required('DISCORD_CLIENT_ID')
  config.clientSecret = required('DISCORD_CLIENT_SECRET')
  config.sessionSecret = required('SESSION_SECRET', 'dev-only-change-me')
  config.invitePermissions = required('DISCORD_INVITE_PERMISSIONS', '3145728')
}

/**
 * Prefer a single JSON line on stdin (from the Electron host) so secrets never
 * sit in the process environment (visible in tools like Process Explorer).
 */
async function loadCredsFromStdin() {
  if (process.env.EZ_RELAY_CREDS_STDIN !== '1') return false

  const line = await new Promise((resolve, reject) => {
    const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity })
    const timer = setTimeout(() => {
      rl.close()
      reject(new Error('Timed out waiting for credentials on stdin'))
    }, 5000)
    rl.once('line', (text) => {
      clearTimeout(timer)
      rl.close()
      resolve(String(text || '').trim())
    })
    rl.once('close', () => {
      clearTimeout(timer)
    })
  })

  const json = JSON.parse(line)
  if (json.DISCORD_BOT_TOKEN) process.env.DISCORD_BOT_TOKEN = String(json.DISCORD_BOT_TOKEN)
  if (json.DISCORD_CLIENT_ID) process.env.DISCORD_CLIENT_ID = String(json.DISCORD_CLIENT_ID)
  if (json.DISCORD_CLIENT_SECRET) process.env.DISCORD_CLIENT_SECRET = String(json.DISCORD_CLIENT_SECRET)
  if (json.SESSION_SECRET) process.env.SESSION_SECRET = String(json.SESSION_SECRET)
  if (json.DISCORD_INVITE_PERMISSIONS) {
    process.env.DISCORD_INVITE_PERMISSIONS = String(json.DISCORD_INVITE_PERMISSIONS)
  }
  return true
}

export async function bootstrapConfig() {
  const fromStdin = await loadCredsFromStdin().catch((err) => {
    console.error('[relay] stdin creds failed', err.message)
    return false
  })
  if (!fromStdin) {
    dotenv.config({ path: path.join(root, '..', '.env') })
  }
  refreshFromEnv()
  scrubSecretEnv()
}

export function inviteUrl() {
  const params = new URLSearchParams({
    client_id: config.clientId,
    permissions: config.invitePermissions,
    scope: 'bot applications.commands',
  })
  return `https://discord.com/oauth2/authorize?${params}`
}

export function assertConfig() {
  const missing = []
  if (!config.botToken) missing.push('DISCORD_BOT_TOKEN')
  if (!config.clientId) missing.push('DISCORD_CLIENT_ID')
  if (!config.clientSecret) missing.push('DISCORD_CLIENT_SECRET')
  return missing
}
