import { Client, GatewayIntentBits, Partials } from 'discord.js'
// Register modern Discord voice encryption (tweetnacl is no longer valid).
import '@stablelib/xchacha20poly1305'
import { config } from './config.js'

/** @type {import('discord.js').Client | null} */
let client = null

export function getClient() {
  return client
}

export async function startBot() {
  if (client) return client

  client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildVoiceStates],
    partials: [Partials.Channel],
  })

  client.once('ready', () => {
    console.log(`[bot] logged in as ${client.user?.tag}`)
  })

  client.on('error', (err) => {
    console.error('[bot] error', err)
  })

  await client.login(config.botToken)
  return client
}
