# EZ Soundboard Discord relay

Local Discord bot + OAuth/WebSocket relay so the desktop app can stream pad/ambience/funnel audio into a voice channel.

**Normal users should not run this manually.** EZ Soundboard starts it for you on `127.0.0.1` only (**Connect Discord** in the toolbar). Packaged Windows builds ship a bundled Node runtime next to this folder so Discord Opus encoding works without a system Node install.

End-user walkthrough: [docs/discord-setup.md](../docs/discord-setup.md).

## Security model

- Listens on **loopback only** (`HOST=127.0.0.1`) by default
- Does **not** open ports to your LAN or the internet
- Players never connect to your PC — they only hear the bot through Discord
- The bot makes **outbound** connections to Discord’s servers

Do not set `HOST=0.0.0.0` unless you intentionally expose the relay and understand the risk.

## Manual / developer setup

1. Create a Discord Application at https://discord.com/developers/applications  
2. Add a **Bot**; copy the bot token  
3. OAuth2 → add redirect: `http://127.0.0.1:8787/oauth/callback`  
4. Copy `.env.example` → `.env` and fill tokens  
5. `npm install` && `npm start`

Invite URL is printed on boot and available from `GET /config`.

## Desktop pairing

1. Server admin invites the bot (Connect + Speak).  
2. App opens `/oauth/login?app_redirect=http://127.0.0.1:<port>/callback`.  
3. App connects WebSocket `/ws?token=<sessionToken>`.  
4. App sends `{ "type": "join" }` while the user is in a voice channel.  
5. App streams binary PCM frames: **48 kHz mono signed 16-bit LE**.

## Control messages

| Message | Purpose |
|---|---|
| `join` / `join`+`force` | Join the user’s current VC (or take over) |
| `leave` | Leave and release guild lock |
| `mute` `{ muted }` | Stop sending board audio (bot stays) |
| `status` / `ping` | Health |

One controller per guild voice session.
