import http from 'node:http'
import { generateDependencyReport } from '@discordjs/voice'
import { assertConfig, bootstrapConfig, config, inviteUrl } from './config.js'
import { startBot } from './bot.js'
import { createHttpApp } from './http.js'
import { attachWebSocketServer } from './ws.js'

async function main() {
  await bootstrapConfig()
  const missing = assertConfig()
  if (missing.length) {
    console.error(`[relay] missing env: ${missing.join(', ')}`)
    console.error('[relay] copy .env.example to .env and fill Discord app credentials')
    process.exit(1)
  }

  console.log('[relay] voice deps:\n' + generateDependencyReport())

  await startBot()

  const app = createHttpApp()
  const server = http.createServer(app)
  attachWebSocketServer(server)

  server.listen(config.port, config.host, () => {
    console.log(
      `[relay] listening on ${config.publicUrl} (${config.host}:${config.port}) — loopback only`,
    )
    console.log(`[relay] invite: ${inviteUrl()}`)
  })
}

main().catch((err) => {
  console.error('[relay] fatal', err)
  process.exit(1)
})
