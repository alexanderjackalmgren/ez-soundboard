# Discord setup (online D&D)

Stream EZ Soundboard pads, ambience, and an optional local audio funnel into a Discord voice channel through a **local bot on your PC**. Players never connect to your computer — they only hear the bot in Discord.

Full walkthrough for the **Connect Discord** panel in the app.

## Security (OPSEC)

- The local relay listens on **`127.0.0.1` only** (loopback).
- Nothing is opened to your LAN or the internet by default.
- Bot credentials are stored **encrypted** with the OS credential store (Windows DPAPI via Electron safeStorage).
- Do **not** change the bind host to `0.0.0.0` unless you intentionally expose the relay and understand the risk.

## What you need

1. A Discord account that can create applications
2. Permission to invite a bot to the campaign server (or a server admin)
3. EZ Soundboard desktop app (Discord features are not available in the browser-only build)
4. Optional: a virtual audio cable (e.g. [VB-Audio Virtual Cable](https://vb-audio.com/Cable/)) for funneling another app into Discord

## 1. Create a Discord application

1. Open the [Discord Developer Portal](https://discord.com/developers/applications) and sign in.
2. **New Application** → name it (e.g. `EZ Soundboard`) → Create.
3. Note the **Application ID** (this is also the **Client ID**).

### Bot

1. Left sidebar → **Bot** → **Add Bot** / **Reset Token**.
2. Copy the **bot token** and store it somewhere safe (you paste it into EZ Soundboard once).
3. You do **not** need Message Content Intent for this feature.

### OAuth2 redirect

1. Left sidebar → **OAuth2**.
2. Under **Redirects**, add exactly:

   ```text
   http://127.0.0.1:8787/oauth/callback
   ```

3. Save changes.
4. Under **Client Secret**, copy the secret (Reset if needed).

Tip: In EZ Soundboard → **Connect Discord**, use **Copy redirect URL** so you paste the exact value Discord expects.

## 2. Configure EZ Soundboard

1. Open the app → toolbar → **Connect Discord**.
2. **Open Developer Portal** (optional shortcut) and finish the steps above if you have not already.
3. Paste:
   - **Client ID** (Application ID)
   - **Client Secret**
   - **Bot token**
4. Click **Save & start relay**.

The app starts a local Node process (`discord-relay`) on `http://127.0.0.1:8787`. Status should show **Relay running (localhost)**.

## 3. Invite the bot

1. In **Connect Discord**, click **Invite bot to server**.
2. Pick the campaign server and authorize **Connect** + **Speak** (the invite uses those permissions).
3. In Discord, join the session **voice channel** yourself (your normal user account).

## 4. Connect and join voice

1. In **Connect Discord**, click **Connect Discord** (OAuth login window).
2. After you are connected as your user, click **Join my voice channel**.
3. The bot joins the same channel. Play pads and ambience as usual — local board playback is muted while transmitting; Discord hears the bot mix.
4. Use **Mute board to Discord** if you need to stop transmitting without leaving the channel.

Only one controller can drive the bot per server at a time. Use **Take over control** if someone else is connected.

## Audio funnel (optional)

Send audio from another app (browser, DAW, video) into the Discord mix:

1. Install a virtual cable.
2. Set the other app’s **playback** device to the cable input (e.g. “CABLE Input”).
3. In **Connect Discord** → **Audio funnel**:
   - Enable the funnel
   - Select the cable’s **recording** device (e.g. “CABLE Output”)
   - Adjust funnel volume
4. Join voice with the bot as above — funnel audio mixes with pads and ambience.

## Troubleshooting

| Symptom | What to try |
|---|---|
| Relay won’t start | Install [Node.js](https://nodejs.org/) 20+ on PATH; check Connect Discord for the error line. Restart the app after installing Node. |
| “Join a Discord voice channel first” | Join a VC in the Discord client, then **Join my voice channel** again. |
| Bot silent / choppy | Leave and rejoin voice; confirm relay is **running**; avoid alt-tab throttling issues by keeping the latest app build. |
| Login / OAuth fails | Confirm the redirect URL is exactly `http://127.0.0.1:8787/oauth/callback` with no trailing slash or `localhost` swap. |
| Want a clean slate | **Clear credentials** in Connect Discord (stops the relay and wipes stored secrets). |

## Developer / manual relay

Normal users should not run the relay by hand. For development:

```bash
cd discord-relay
cp .env.example .env   # fill Discord credentials; keep HOST=127.0.0.1
npm install
npm start
```

See also [`discord-relay/README.md`](../discord-relay/README.md).

## Related links

- App entry: toolbar → **Connect Discord**
- Repo: https://github.com/alexanderjackalmgren/ez-soundboard
- This guide (raw): https://github.com/alexanderjackalmgren/ez-soundboard/blob/main/docs/discord-setup.md
