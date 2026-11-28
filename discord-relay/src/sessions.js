import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { config } from './config.js'

/** @typedef {{ id: string, userId: string, username: string, avatar: string | null, createdAt: number }} Session */

/** @type {Map<string, Session>} */
const sessions = new Map()

/** Pending OAuth: state → { appRedirect, createdAt } */
const oauthPending = new Map()

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 14
const OAUTH_TTL_MS = 1000 * 60 * 15

function sign(value) {
  return createHmac('sha256', config.sessionSecret).update(value).digest('base64url')
}

export function createOAuthState(appRedirect) {
  const state = randomBytes(16).toString('hex')
  oauthPending.set(state, { appRedirect, createdAt: Date.now() })
  return state
}

export function takeOAuthState(state) {
  const pending = oauthPending.get(state)
  oauthPending.delete(state)
  if (!pending) return null
  if (Date.now() - pending.createdAt > OAUTH_TTL_MS) return null
  return pending
}

export function createSession(user) {
  const id = randomBytes(24).toString('base64url')
  /** @type {Session} */
  const session = {
    id,
    userId: user.id,
    username: user.username || user.global_name || 'user',
    avatar: user.avatar || null,
    createdAt: Date.now(),
  }
  sessions.set(id, session)
  return session
}

export function getSession(id) {
  if (!id) return null
  const session = sessions.get(id)
  if (!session) return null
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(id)
    return null
  }
  return session
}

export function destroySession(id) {
  sessions.delete(id)
}

export function mintAppToken(sessionId) {
  const sig = sign(sessionId)
  return `${sessionId}.${sig}`
}

export function parseAppToken(token) {
  if (!token || typeof token !== 'string') return null
  const idx = token.lastIndexOf('.')
  if (idx <= 0) return null
  const sessionId = token.slice(0, idx)
  const sig = token.slice(idx + 1)
  const expected = sign(sessionId)
  try {
    const a = Buffer.from(sig)
    const b = Buffer.from(expected)
    if (a.length !== b.length || !timingSafeEqual(a, b)) return null
  } catch {
    return null
  }
  return getSession(sessionId)
}

export function pruneExpired() {
  const now = Date.now()
  for (const [key, value] of oauthPending) {
    if (now - value.createdAt > OAUTH_TTL_MS) oauthPending.delete(key)
  }
  for (const [key, value] of sessions) {
    if (now - value.createdAt > SESSION_TTL_MS) sessions.delete(key)
  }
}

setInterval(pruneExpired, 60_000).unref?.()
