/** Local loopback relay — managed by the desktop app (not a public service). */
export const DISCORD_RELAY_URL = (
  import.meta.env.VITE_DISCORD_RELAY_URL || 'http://127.0.0.1:8787'
).replace(/\/$/, '')

export type DiscordConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'in_voice'
  | 'error'

export interface DiscordStatus {
  state: DiscordConnectionState
  username: string | null
  userId: string | null
  guildId: string | null
  channelId: string | null
  channelName: string | null
  guildName: string | null
  muted: boolean
  errorCode: string | null
  errorMessage: string | null
  inviteUrl: string | null
  controller: { userId: string; username: string } | null
}

export const EMPTY_DISCORD_STATUS: DiscordStatus = {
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

export type DiscordRelayRunState = 'stopped' | 'starting' | 'running' | 'error'

export interface DiscordRelayStatus {
  state: DiscordRelayRunState
  configured: boolean
  clientId: string | null
  redirectUri: string
  portalUrl: string
  relayUrl: string
  boundHost: string
  port: number
  errorMessage: string | null
  lastLogLine: string | null
}

export const EMPTY_DISCORD_RELAY_STATUS: DiscordRelayStatus = {
  state: 'stopped',
  configured: false,
  clientId: null,
  redirectUri: 'http://127.0.0.1:8787/oauth/callback',
  portalUrl: 'https://discord.com/developers/applications',
  relayUrl: DISCORD_RELAY_URL,
  boundHost: '127.0.0.1',
  port: 8787,
  errorMessage: null,
  lastLogLine: null,
}
