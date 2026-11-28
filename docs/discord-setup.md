# Discord setup (online D&D)

Stream EZ Soundboard pads, ambience, and an optional local audio funnel into a Discord voice channel through **a bot you create and run yourself**.

Players never connect to your computer — they only hear **your** bot inside Discord.

## Your bot, your credentials — not a shared service

EZ Soundboard does **not** ship a shared Discord bot or talk to a third-party relay in the cloud.

1. **You** create an Application in the [Discord Developer Portal](https://discord.com/developers/applications).
2. **You** paste that app’s **Client ID**, **Client Secret**, and **Bot token** into **Connect Discord**.
3. The app starts a **local** process on your PC only (`127.0.0.1:8787`) using those secrets.
4. When you click **Connect Discord**, Discord’s OAuth login authorizes **your** application — the same Client ID you entered — so the desktop app can control **your** bot in voice.

Nothing about this flow sends your board audio to a vendor-hosted bot. If the credentials are wrong or missing, there is no fallback “EZ Soundboard official bot.”

**OPSEC**

- Relay listens on **loopback only** (`127.0.0.1`).
- Credentials are stored **encrypted** with the OS credential store (Windows DPAPI via Electron safeStorage).
- Do **not** change the bind host to `0.0.0.0` unless you intentionally expose the relay.

## What you need

1. A Discord account that can create applications
2. Permission to invite a bot to the campaign server (or a server admin)
3. EZ Soundboard **desktop** app (Discord features need Electron + local relay)
4. Optional: a virtual audio cable (e.g. [VB-Audio Virtual Cable](https://vb-audio.com/Cable/)) for the audio funnel

---

## Part A — Create your Discord application

### 1. Open the Developer Portal

Go to [discord.com/developers/applications](https://discord.com/developers/applications) and sign in.

The first time (or on a fresh account), Discord may ask **“What brings you to the Developer Portal?”** before you see Applications. Select **Build a Bot**, then **Continue to Portal** (or **Skip** if you prefer — you can still create a bot afterward).

![Developer Portal onboarding — select Build a Bot](screenshots/discord-setup/00-portal-onboarding.png)

When you reach the Applications list, click **New Application**.

![Discord Developer Portal — Applications list](screenshots/discord-setup/01-developer-portal.png)

### 2. Name the application

Pick any name (this is what people will see as the bot’s app identity). Accept the Developer Terms → **Create**.

![Create a new app dialog](screenshots/discord-setup/02-create-application.png)

### 3. Copy the Application ID (Client ID)

On **General Information**, copy **Application ID**.  
In EZ Soundboard this is the **Client ID**.

> Do **not** use the **Public Key** for EZ Soundboard. Only Application ID / Client ID, Client Secret, and Bot token are required.

![General Information — Application ID](screenshots/discord-setup/03-application-id.png)

### 4. Create the bot and copy the token

Left sidebar → **Bot**.

- If prompted, **Add Bot** / **Reset Token**.
- Copy the token **immediately** (Discord only shows it once). Paste it somewhere temporary until you enter it in EZ Soundboard.

![Bot page — token](screenshots/discord-setup/04-bot-token.png)

### 5. Privileged intents (leave off)

Still on **Bot**, scroll to **Privileged Gateway Intents**.

For EZ Soundboard you can leave **Presence**, **Server Members**, and **Message Content** **off**. The board does not need them.

Keep **Public Bot** on if other people on the campaign server should be able to invite it with the invite link (typical for a D&D table).

![Bot — Public Bot and privileged intents](screenshots/discord-setup/05-bot-intents.png)

### 6. Voice permissions (Connect + Speak)

On the Bot page, under **Bot Permissions**, enable only:

- **Connect**
- **Speak**

That produces permissions integer `3145728` — the same rights the in-app **Invite bot to server** link requests. You do not need Administrator or text permissions.

![Bot Permissions — Connect and Speak](screenshots/discord-setup/06-bot-permissions.png)

### 7. OAuth2 redirect + Client Secret

Left sidebar → **OAuth2**.

1. Under **Redirects**, add exactly:

   ```text
   http://127.0.0.1:8787/oauth/callback
   ```

   Tip: in EZ Soundboard you can click **Copy redirect URL** and paste that value here so it matches character-for-character. Do not use `localhost` instead of `127.0.0.1`.

2. Click **Save Changes**.

3. Under **Client information**, copy **Client ID** (same as Application ID) and **Client Secret**.  
   If the secret shows “Hidden for security,” click **Reset Secret**, then **Copy**. Store it with the bot token until you paste both into the app.

![OAuth2 — Client ID / Secret and redirect](screenshots/discord-setup/07-oauth2-redirect.png)

You should now have three values that belong **only to your app**:

| Paste into EZ Soundboard | From Discord |
|---|---|
| Client ID | Application ID / OAuth2 Client ID |
| Client Secret | OAuth2 → Client Secret |
| Bot token | Bot → Token |

---

## Part B — Wire it into EZ Soundboard

### 8. Open Connect Discord

In the toolbar, click **Connect Discord** (between Sound Grabber and Options).

![Toolbar — Connect Discord](screenshots/discord-setup/08-toolbar-connect-discord.png)

### 9. Local bot relay panel

The panel explains the one-time setup and shows relay status. Use **Full setup guide** to open this document on GitHub. **Open Developer Portal** jumps to Discord. **Copy redirect URL** copies the OAuth callback for step 7.

If you already saved credentials earlier, use **Edit credentials** to update them.

![Connect Discord panel](screenshots/discord-setup/09-connect-panel.png)

### 10. Paste your credentials and save

Enter the three values from **your** Discord application → **Save & start relay**.

Leaving Client Secret / Bot token blank on a later edit keeps the previously saved secret (placeholders say “Leave blank to keep saved value”).

![Credentials form](screenshots/discord-setup/10-credentials-form.png)

The app starts `discord-relay` on your machine with those secrets. Status should read **Relay running (localhost)** plus your App ID. That App ID is the Client ID you entered — confirmation you are talking to **your** application, not a shared one.

### 11. Start relay (if stopped) and connect your Discord user

If the relay was stopped, click **Start relay**. Then click **Connect Discord**.

A browser/OAuth window opens against Discord for **your** Client ID. Sign in and authorize. Afterward the panel shows **Connected as** your Discord username.

![Start relay and Connect Discord](screenshots/discord-setup/11-start-relay-connect.png)

*(Screenshot note: the OAuth consent window itself is Discord’s standard authorize page for the application you named — approve it so EZ Soundboard can drive your bot.)*

### 12. Invite the bot and join voice

1. Sit in the campaign **voice channel** in the Discord client (your normal user).
2. In the panel, click **Invite bot to server** → pick the server → authorize (Connect + Speak).
3. Click **Join my voice channel**. Your bot joins the same channel.

![Invite bot and Join my voice channel](screenshots/discord-setup/12-invite-and-join.png)

*(Screenshot note: after invite, Discord’s browser UI asks which server to add the bot to. After **Join my voice channel**, you should see your bot in the voice member list; when the board plays, it shows as speaking.)*

Play pads and ambience as usual. While transmitting, local board playback is muted so you do not double-hear; Discord users hear the bot mix. Use **Mute board to Discord** to stop transmitting without leaving the channel.

Only one controller can drive the bot per server at a time. Use **Take over control** if someone else is connected.

---

## Audio funnel (optional)

Send audio from another app (browser, DAW, video) into the Discord mix — still through **your** bot:

1. Install a virtual cable.
2. Set the other app’s **playback** device to the cable input (e.g. “CABLE Input”).
3. In **Connect Discord** → **Audio funnel**:
   - Enable the funnel
   - Select the cable’s **recording** device (e.g. “CABLE Output”)
   - Adjust funnel volume
4. Stay in voice with the bot joined — funnel audio mixes with pads and ambience.

---

## Troubleshooting

| Symptom | What to try |
|---|---|
| Relay won’t start | **Installer / portable:** reinstall the app (bundled Node should be present). Check the error line in Connect Discord. **Dev / manual relay:** install [Node.js](https://nodejs.org/) 20+ on PATH and restart. |
| “Join a Discord voice channel first” | Join a VC in the Discord **client**, then **Join my voice channel** again. |
| OAuth / login fails | Redirect must be exactly `http://127.0.0.1:8787/oauth/callback` (no `localhost`, no trailing slash). Client ID/Secret must be from the **same** application as the bot token. |
| Bot silent or choppy | Confirm **Relay running**; Leave and rejoin voice; use a current build with the Discord transmit fixes. |
| Wrong bot / unexpected app name | You pasted another application’s credentials. **Remove saved credentials**, create or select the correct app in the portal, paste again. |
| Clean slate | **Remove saved credentials** (stops the relay and wipes stored secrets). |

---

## Developer / manual relay

Normal users should not run the relay by hand. For development:

```bash
cd discord-relay
cp .env.example .env   # fill YOUR Discord credentials; keep HOST=127.0.0.1
npm install
npm start
```

See also [`discord-relay/README.md`](../discord-relay/README.md).

## Related links

- App entry: toolbar → **Connect Discord**
- Repo: https://github.com/alexanderjackalmgren/ez-soundboard
- This guide: https://github.com/alexanderjackalmgren/ez-soundboard/blob/main/docs/discord-setup.md
