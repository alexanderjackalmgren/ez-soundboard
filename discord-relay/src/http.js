import express from 'express'
import { config, inviteUrl } from './config.js'
import {
  createOAuthState,
  createSession,
  destroySession,
  mintAppToken,
  parseAppToken,
  takeOAuthState,
} from './sessions.js'

export function createHttpApp() {
  const app = express()
  app.use(express.json({ limit: '32kb' }))

  app.get('/health', (_req, res) => {
    res.json({ ok: true, service: 'ez-soundboard-discord-relay' })
  })

  app.get('/config', (_req, res) => {
    res.json({
      inviteUrl: inviteUrl(),
      publicUrl: config.publicUrl,
      oauthPath: '/oauth/login',
      wsPath: '/ws',
    })
  })

  app.get('/oauth/login', (req, res) => {
    const appRedirect = String(req.query.app_redirect || '').trim()
    if (!appRedirect.startsWith('http://127.0.0.1:') && !appRedirect.startsWith('http://localhost:')) {
      res.status(400).send('app_redirect must be a localhost URL')
      return
    }
    const state = createOAuthState(appRedirect)
    const params = new URLSearchParams({
      client_id: config.clientId,
      response_type: 'code',
      scope: 'identify',
      redirect_uri: `${config.publicUrl}/oauth/callback`,
      state,
      prompt: 'none',
    })
    // Allow consent when needed
    params.delete('prompt')
    res.redirect(`https://discord.com/api/oauth2/authorize?${params}`)
  })

  app.get('/oauth/callback', async (req, res) => {
    const code = String(req.query.code || '')
    const state = String(req.query.state || '')
    const pending = takeOAuthState(state)
    if (!pending || !code) {
      res.status(400).send('Invalid or expired OAuth state')
      return
    }

    try {
      const body = new URLSearchParams({
        client_id: config.clientId,
        client_secret: config.clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: `${config.publicUrl}/oauth/callback`,
      })
      const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
      })
      if (!tokenRes.ok) {
        const text = await tokenRes.text()
        throw new Error(`token exchange failed: ${tokenRes.status} ${text}`)
      }
      const tokenJson = await tokenRes.json()
      const userRes = await fetch('https://discord.com/api/users/@me', {
        headers: { Authorization: `Bearer ${tokenJson.access_token}` },
      })
      if (!userRes.ok) throw new Error('failed to fetch Discord user')
      const user = await userRes.json()
      const session = createSession(user)
      const appToken = mintAppToken(session.id)
      const redirect = new URL(pending.appRedirect)
      redirect.searchParams.set('token', appToken)
      redirect.searchParams.set('username', session.username)
      redirect.searchParams.set('user_id', session.userId)
      res.redirect(redirect.toString())
    } catch (err) {
      console.error('[oauth]', err)
      res.status(500).send('OAuth failed')
    }
  })

  app.get('/session', (req, res) => {
    const session = parseAppToken(String(req.headers.authorization?.replace(/^Bearer\s+/i, '') || ''))
    if (!session) {
      res.status(401).json({ ok: false, code: 'unauthorized' })
      return
    }
    res.json({
      ok: true,
      userId: session.userId,
      username: session.username,
      avatar: session.avatar,
    })
  })

  app.post('/session/logout', (req, res) => {
    const session = parseAppToken(String(req.headers.authorization?.replace(/^Bearer\s+/i, '') || ''))
    if (session) destroySession(session.id)
    res.json({ ok: true })
  })

  return app
}
