import { useEffect, useState } from 'react'
import { LOCALES, type Locale } from '../i18n/locales'
import { useI18n } from '../i18n/I18nContext'
import { APP_AUTHOR, APP_GITHUB_URL, APP_REPO_URL } from '../lib/appMeta'
import type { MediaPathInfo, ProfileInfo } from '../types/soundboard'

interface AudioOutputOption {
  deviceId: string
  label: string
}

interface OptionsPanelProps {
  open: boolean
  locale: Locale
  appVersion: string
  rows: number
  cols: number
  sceneWidgetVisible: boolean
  outputDeviceId?: string | null
  mediaInfo: MediaPathInfo | null
  profiles: ProfileInfo[]
  activeProfileId?: string | null
  onLocale: (locale: Locale) => void
  onSceneWidgetVisible: (visible: boolean) => void
  onOutputDevice: (deviceId: string | null) => void
  onOpenMediaFolder: () => void
  onPickMediaFolder: () => void
  onResetMediaFolder: () => void
  onRenameProfile: (id: string, name: string) => void
  onDeleteProfile: (id: string) => void
  onClose: () => void
}

export function OptionsPanel({
  open,
  locale,
  appVersion,
  rows,
  cols,
  sceneWidgetVisible,
  outputDeviceId,
  mediaInfo,
  profiles,
  activeProfileId,
  onLocale,
  onSceneWidgetVisible,
  onOutputDevice,
  onOpenMediaFolder,
  onPickMediaFolder,
  onResetMediaFolder,
  onRenameProfile,
  onDeleteProfile,
  onClose,
}: OptionsPanelProps) {
  const { t } = useI18n()
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState('')
  const [outputs, setOutputs] = useState<AudioOutputOption[]>([])

  useEffect(() => {
    if (!open) {
      setConfirmDeleteId(null)
      setEditingId(null)
      setEditName('')
      return
    }

    let cancelled = false
    async function loadOutputs() {
      if (!navigator.mediaDevices?.enumerateDevices) {
        setOutputs([])
        return
      }
      try {
        // Unlock labels in Chromium when possible
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
          stream.getTracks().forEach((track) => track.stop())
        } catch {
          // labels may stay generic without mic permission
        }
        const devices = await navigator.mediaDevices.enumerateDevices()
        if (cancelled) return
        setOutputs(
          devices
            .filter((d) => d.kind === 'audiooutput')
            .map((d, index) => ({
              deviceId: d.deviceId,
              label: d.label || `${t('outputDeviceFallback')} ${index + 1}`,
            })),
        )
      } catch {
        if (!cancelled) setOutputs([])
      }
    }
    void loadOutputs()
    return () => {
      cancelled = true
    }
  }, [open, t])

  if (!open) return null

  function startRename(profile: ProfileInfo) {
    setConfirmDeleteId(null)
    setEditingId(profile.id)
    setEditName(profile.name)
  }

  function commitRename() {
    if (!editingId) return
    const name = editName.trim()
    if (!name) return
    onRenameProfile(editingId, name)
    setEditingId(null)
    setEditName('')
  }

  function cancelRename() {
    setEditingId(null)
    setEditName('')
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="options-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onClose} />
      <div className="modal__card modal__card--wide">
        <header className="modal__header">
          <h2 id="options-title">{t('optionsTitle')}</h2>
          <button type="button" onClick={onClose}>
            {t('close')}
          </button>
        </header>

        <label className="modal__field">
          <span>{t('language')}</span>
          <select value={locale} onChange={(e) => onLocale(e.target.value as Locale)}>
            {LOCALES.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </label>

        <div className="modal__field">
          <span>{t('gridLayout')}</span>
          <p className="modal__meta">
            {t('gridSize')}: {rows}×{cols}
          </p>
        </div>

        <label className="modal__check">
          <input
            type="checkbox"
            checked={sceneWidgetVisible}
            onChange={(e) => onSceneWidgetVisible(e.target.checked)}
          />
          <span>{t('sceneWidget')}</span>
        </label>
        <p className="modal__meta">{t('sceneWidgetHint')}</p>

        <label className="modal__field">
          <span>{t('outputDevice')}</span>
          <select
            value={outputDeviceId || ''}
            onChange={(e) => onOutputDevice(e.target.value || null)}
          >
            <option value="">{t('outputDeviceDefault')}</option>
            {outputs.map((device) => (
              <option key={device.deviceId} value={device.deviceId}>
                {device.label}
              </option>
            ))}
          </select>
        </label>
        <p className="modal__meta">{t('outputDeviceHint')}</p>

        <div className="modal__section">
          <h3>{t('mediaFolder')}</h3>
          <p className="modal__path" title={mediaInfo?.path}>
            {mediaInfo?.path ?? '…'}
          </p>
          {mediaInfo?.isCustom ? (
            <p className="modal__meta">{t('mediaFolderCustom')}</p>
          ) : (
            <p className="modal__meta">{t('mediaFolderDefault')}</p>
          )}
          <div className="modal__actions">
            <button type="button" className="modal__btn" onClick={onPickMediaFolder}>
              {t('chooseMediaFolder')}
            </button>
            <button type="button" className="modal__btn" onClick={onOpenMediaFolder}>
              {t('openMediaFolder')}
            </button>
            {mediaInfo?.isCustom ? (
              <button type="button" className="modal__btn" onClick={onResetMediaFolder}>
                {t('resetMediaFolder')}
              </button>
            ) : null}
          </div>
        </div>

        <div className="modal__section">
          <h3>{t('profilesEditor')}</h3>
          <p className="modal__meta">{t('profilesEditorHint')}</p>
          {profiles.length ? (
            <ul className="profile-list">
              {profiles.map((profile) => {
                const isActive = activeProfileId === profile.id
                const isEditing = editingId === profile.id
                return (
                  <li key={profile.id} className="profile-list__item">
                    <div className="profile-list__meta">
                      {isEditing ? (
                        <input
                          className="profile-list__name-input"
                          type="text"
                          value={editName}
                          aria-label={t('profileName')}
                          autoFocus
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault()
                              commitRename()
                            }
                            if (e.key === 'Escape') {
                              e.preventDefault()
                              cancelRename()
                            }
                          }}
                        />
                      ) : (
                        <div className="profile-list__title-row">
                          <strong>{profile.name}</strong>
                          {isActive ? (
                            <span className="profile-list__badge">{t('activeBadge')}</span>
                          ) : null}
                        </div>
                      )}
                      {profile.updatedAt && !isEditing ? (
                        <span className="modal__meta">
                          {new Date(profile.updatedAt).toLocaleString()}
                        </span>
                      ) : null}
                    </div>
                    <div className="profile-list__actions">
                      {isEditing ? (
                        <>
                          <button type="button" onClick={commitRename} disabled={!editName.trim()}>
                            {t('saveProfile')}
                          </button>
                          <button type="button" onClick={cancelRename}>
                            {t('cancel')}
                          </button>
                        </>
                      ) : confirmDeleteId === profile.id ? (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteProfile(profile.id)
                              setConfirmDeleteId(null)
                            }}
                          >
                            {t('confirmDelete')}
                          </button>
                          <button type="button" onClick={() => setConfirmDeleteId(null)}>
                            {t('cancel')}
                          </button>
                        </>
                      ) : (
                        <>
                          <button type="button" onClick={() => startRename(profile)}>
                            {t('renameProfile')}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(null)
                              setConfirmDeleteId(profile.id)
                            }}
                          >
                            {t('deleteProfile')}
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="modal__meta">{t('profilesEmpty')}</p>
          )}
        </div>

        <div className="modal__section">
          <h3>{t('about')}</h3>
          <p className="modal__meta">
            {t('appName')} · v{appVersion}
          </p>
          <p className="modal__meta">
            {t('aboutAuthor')}: {APP_AUTHOR}
          </p>
          <div className="modal__actions">
            <button
              type="button"
              className="modal__btn"
              onClick={() => void window.ezApi?.openExternal(APP_GITHUB_URL)}
            >
              {t('aboutGithub')}
            </button>
            <button
              type="button"
              className="modal__btn"
              onClick={() => void window.ezApi?.openExternal(APP_REPO_URL)}
            >
              {t('aboutRepo')}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
