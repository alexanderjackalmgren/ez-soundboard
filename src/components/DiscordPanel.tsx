import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { APP_DISCORD_SETUP_URL } from '../lib/appMeta'
import type { DiscordRelayStatus, DiscordStatus } from '../lib/discordConfig'

interface AudioDeviceOption {
  deviceId: string
  label: string
}

interface DiscordPanelProps {
  open: boolean
  discordFunnelEnabled?: boolean
  discordFunnelDeviceId?: string | null
  discordFunnelVolume?: number
  onDiscordFunnelEnabled: (enabled: boolean) => void
  onDiscordFunnelDevice: (deviceId: string | null) => void
  onDiscordFunnelVolume: (volume: number) => void
  discord: DiscordStatus
  discordBusy: boolean
  onDiscordLogin: () => void
  onDiscordLogout: () => void
  onDiscordJoin: (force?: boolean) => void
  onDiscordLeave: () => void
  onDiscordMute: (muted: boolean) => void
  discordRelay: DiscordRelayStatus
  discordRelayBusy: boolean
  onDiscordRelaySaveAndStart: (creds: {
    clientId: string
    clientSecret: string
    botToken: string
  }) => void
  onDiscordRelayStart: () => void
  onDiscordRelayStop: () => void
  onDiscordRelayClear: () => void
  onClose: () => void
}

export function DiscordPanel({
  open,
  discordFunnelEnabled = false,
  discordFunnelDeviceId,
  discordFunnelVolume = 1,
  onDiscordFunnelEnabled,
  onDiscordFunnelDevice,
  onDiscordFunnelVolume,
  discord,
  discordBusy,
  onDiscordLogin,
  onDiscordLogout,
  onDiscordJoin,
  onDiscordLeave,
  onDiscordMute,
  discordRelay,
  discordRelayBusy,
  onDiscordRelaySaveAndStart,
  onDiscordRelayStart,
  onDiscordRelayStop,
  onDiscordRelayClear,
  onClose,
}: DiscordPanelProps) {
  const { t } = useI18n()
  const [clientId, setClientId] = useState('')
  const [clientSecret, setClientSecret] = useState('')
  const [botToken, setBotToken] = useState('')
  const [showSetupForm, setShowSetupForm] = useState(false)
  const [copiedRedirect, setCopiedRedirect] = useState(false)
  const [inputs, setInputs] = useState<AudioDeviceOption[]>([])

  function fill(template: string, vars: Record<string, string>) {
    return Object.entries(vars).reduce(
      (text, [key, value]) => text.replaceAll(`{${key}}`, value),
      template,
    )
  }

  useEffect(() => {
    if (!open) return
    setShowSetupForm(!discordRelay.configured)
    if (discordRelay.clientId) setClientId(discordRelay.clientId)
  }, [open, discordRelay.configured, discordRelay.clientId])

  useEffect(() => {
    if (!open) return
    let cancelled = false
    async function loadInputs() {
      if (!navigator.mediaDevices?.enumerateDevices) {
        setInputs([])
        return
      }
      try {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          stream.getTracks().forEach((track) => track.stop())
        } catch {
          // labels may stay generic
        }
        const devices = await navigator.mediaDevices.enumerateDevices()
        if (cancelled) return
        setInputs(
          devices
            .filter((d) => d.kind === 'audioinput')
            .map((d, index) => ({
              deviceId: d.deviceId,
              label: d.label || `${t('discordFunnelDeviceFallback')} ${index + 1}`,
            })),
        )
      } catch {
        if (!cancelled) setInputs([])
      }
    }
    void loadInputs()
    return () => {
      cancelled = true
    }
  }, [open, t])

  if (!open) return null

  const relayStateLabel =
    discordRelay.state === 'running'
      ? t('discordRelayRunning')
      : discordRelay.state === 'starting'
        ? t('discordRelayStarting')
        : discordRelay.state === 'error'
          ? t('discordRelayError')
          : t('discordRelayStopped')

  const discordStatusLabel =
    discord.state === 'in_voice'
      ? fill(t('discordStatusInVoice'), {
          channel: discord.channelName || discord.channelId || '…',
        })
      : discord.state === 'connected'
        ? fill(t('discordStatusConnected'), { name: discord.username || '…' })
        : discord.state === 'connecting'
          ? t('discordStatusConnecting')
          : discord.state === 'error'
            ? t('discordStatusError')
            : t('discordStatusDisconnected')

  async function copyRedirect() {
    try {
      await navigator.clipboard.writeText(discordRelay.redirectUri)
      setCopiedRedirect(true)
      window.setTimeout(() => setCopiedRedirect(false), 2000)
    } catch {
      // ignore
    }
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="discord-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onClose} />
      <div className="modal__card modal__card--wide">
        <header className="modal__header">
          <h2 id="discord-title">{t('discordPanelTitle')}</h2>
          <button type="button" onClick={onClose}>
            {t('close')}
          </button>
        </header>

        <div className="modal__section">
          <p className="modal__meta">{t('discordHint')}</p>
          <p className="modal__meta">{t('discordOpsec')}</p>
          <div className="modal__actions">
            <button
              type="button"
              className="modal__btn"
              onClick={() => void window.ezApi?.openExternal(APP_DISCORD_SETUP_URL)}
            >
              {t('discordSetupGuide')}
            </button>
          </div>

          <h4 className="modal__subheading">{t('discordRelaySetup')}</h4>
          <p className="modal__meta">
            {relayStateLabel}
            {discordRelay.configured && discordRelay.clientId
              ? ` · ${fill(t('discordRelayClient'), { id: discordRelay.clientId })}`
              : ''}
          </p>
          {discordRelay.errorMessage ? (
            <p className="modal__meta">{discordRelay.errorMessage}</p>
          ) : null}

          <ol className="modal__steps">
            <li>{t('discordSetupStep1')}</li>
            <li>{t('discordSetupStep2')}</li>
            <li>{t('discordSetupStep3')}</li>
            <li>{t('discordSetupStep4')}</li>
          </ol>

          <div className="modal__actions">
            <button
              type="button"
              className="modal__btn"
              onClick={() => void window.ezApi?.openExternal(discordRelay.portalUrl)}
            >
              {t('discordOpenPortal')}
            </button>
            <button type="button" className="modal__btn" onClick={() => void copyRedirect()}>
              {copiedRedirect ? t('discordRedirectCopied') : t('discordCopyRedirect')}
            </button>
            {discordRelay.configured ? (
              <button
                type="button"
                className="modal__btn"
                onClick={() => setShowSetupForm((v) => !v)}
              >
                {showSetupForm ? t('discordHideCredentials') : t('discordEditCredentials')}
              </button>
            ) : null}
          </div>
          <p className="modal__path" title={discordRelay.redirectUri}>
            {t('discordRedirectLabel')}: {discordRelay.redirectUri}
          </p>

          {showSetupForm || !discordRelay.configured ? (
            <div className="modal__stack">
              <label className="modal__field">
                <span>{t('discordClientId')}</span>
                <input
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  placeholder="Application ID"
                />
              </label>
              <label className="modal__field">
                <span>{t('discordClientSecret')}</span>
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={clientSecret}
                  onChange={(e) => setClientSecret(e.target.value)}
                  placeholder={
                    discordRelay.configured ? t('discordSecretKeep') : 'OAuth2 Client Secret'
                  }
                />
              </label>
              <label className="modal__field">
                <span>{t('discordBotToken')}</span>
                <input
                  type="password"
                  autoComplete="off"
                  spellCheck={false}
                  value={botToken}
                  onChange={(e) => setBotToken(e.target.value)}
                  placeholder={
                    discordRelay.configured ? t('discordSecretKeep') : 'Bot token'
                  }
                />
              </label>
              <div className="modal__actions">
                <button
                  type="button"
                  className="modal__btn"
                  disabled={
                    discordRelayBusy ||
                    !clientId.trim() ||
                    (!discordRelay.configured && (!clientSecret.trim() || !botToken.trim()))
                  }
                  onClick={() => {
                    onDiscordRelaySaveAndStart({
                      clientId: clientId.trim(),
                      clientSecret: clientSecret.trim(),
                      botToken: botToken.trim(),
                    })
                    setClientSecret('')
                    setBotToken('')
                    setShowSetupForm(false)
                  }}
                >
                  {t('discordSaveStartRelay')}
                </button>
              </div>
            </div>
          ) : null}

          <div className="modal__actions">
            {discordRelay.configured && discordRelay.state !== 'running' ? (
              <button
                type="button"
                className="modal__btn"
                disabled={discordRelayBusy}
                onClick={onDiscordRelayStart}
              >
                {t('discordStartRelay')}
              </button>
            ) : null}
            {discordRelay.state === 'running' || discordRelay.state === 'starting' ? (
              <button
                type="button"
                className="modal__btn"
                disabled={discordRelayBusy}
                onClick={onDiscordRelayStop}
              >
                {t('discordStopRelay')}
              </button>
            ) : null}
            {discordRelay.configured ? (
              <button
                type="button"
                className="modal__btn"
                disabled={discordRelayBusy}
                onClick={onDiscordRelayClear}
              >
                {t('discordClearRelay')}
              </button>
            ) : null}
          </div>

          <h4 className="modal__subheading">{t('discordSession')}</h4>
          <p className="modal__meta">{discordStatusLabel}</p>
          {discord.errorCode === 'not_in_voice' ? (
            <p className="modal__meta">{t('discordNeedVoice')}</p>
          ) : null}
          {discord.errorCode === 'locked' && discord.controller ? (
            <p className="modal__meta">
              {fill(t('discordControlledBy'), { name: discord.controller.username })}
            </p>
          ) : null}
          {discord.errorMessage && discord.state === 'error' ? (
            <p className="modal__meta">{discord.errorMessage}</p>
          ) : null}
          <div className="modal__actions">
            {discord.inviteUrl ? (
              <button
                type="button"
                className="modal__btn"
                disabled={discordRelay.state !== 'running'}
                onClick={() => void window.ezApi?.openExternal(discord.inviteUrl!)}
              >
                {t('discordInvite')}
              </button>
            ) : null}
            {discord.state === 'disconnected' || discord.state === 'error' ? (
              <button
                type="button"
                className="modal__btn"
                disabled={discordBusy}
                onClick={onDiscordLogin}
              >
                {t('discordConnect')}
              </button>
            ) : (
              <button
                type="button"
                className="modal__btn"
                disabled={discordBusy}
                onClick={onDiscordLogout}
              >
                {t('discordDisconnect')}
              </button>
            )}
            {discord.state === 'connected' || discord.state === 'in_voice' ? (
              discord.state === 'in_voice' ? (
                <button
                  type="button"
                  className="modal__btn"
                  disabled={discordBusy}
                  onClick={onDiscordLeave}
                >
                  {t('discordLeave')}
                </button>
              ) : (
                <button
                  type="button"
                  className="modal__btn"
                  disabled={discordBusy}
                  onClick={() => onDiscordJoin(false)}
                >
                  {t('discordJoin')}
                </button>
              )
            ) : null}
            {discord.errorCode === 'locked' ? (
              <button
                type="button"
                className="modal__btn"
                disabled={discordBusy}
                onClick={() => onDiscordJoin(true)}
              >
                {t('discordTakeOver')}
              </button>
            ) : null}
            {discord.state === 'in_voice' ? (
              <button
                type="button"
                className="modal__btn"
                disabled={discordBusy}
                onClick={() => onDiscordMute(!discord.muted)}
              >
                {discord.muted ? t('discordUnmute') : t('discordMute')}
              </button>
            ) : null}
          </div>

          <h4 className="modal__subheading">{t('discordFunnel')}</h4>
          <p className="modal__meta">{t('discordFunnelHint')}</p>
          <label className="modal__check">
            <input
              type="checkbox"
              checked={discordFunnelEnabled}
              onChange={(e) => onDiscordFunnelEnabled(e.target.checked)}
            />
            <span>{t('discordFunnelEnable')}</span>
          </label>
          <label className="modal__field">
            <span>{t('discordFunnelDevice')}</span>
            <select
              value={discordFunnelDeviceId || ''}
              disabled={!discordFunnelEnabled}
              onChange={(e) => onDiscordFunnelDevice(e.target.value || null)}
            >
              <option value="">{t('discordFunnelDeviceNone')}</option>
              {inputs.map((device) => (
                <option key={device.deviceId} value={device.deviceId}>
                  {device.label}
                </option>
              ))}
            </select>
          </label>
          <label className="modal__field">
            <span>
              {t('discordFunnelVolume')} {Math.round((discordFunnelVolume ?? 1) * 100)}%
            </span>
            <input
              type="range"
              min={0}
              max={100}
              step={1}
              disabled={!discordFunnelEnabled}
              value={Math.round((discordFunnelVolume ?? 1) * 100)}
              onChange={(e) => onDiscordFunnelVolume(Number(e.target.value) / 100)}
            />
          </label>
        </div>
      </div>
    </div>
  )
}
