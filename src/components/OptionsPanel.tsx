import { useEffect, useState } from 'react'
import { LOCALES, type Locale } from '../i18n/locales'
import { useI18n } from '../i18n/I18nContext'
import type { ProfileInfo } from '../types/soundboard'

interface OptionsPanelProps {
  open: boolean
  locale: Locale
  appVersion: string
  rows: number
  cols: number
  sceneWidgetVisible: boolean
  activeProfileName?: string | null
  profiles: ProfileInfo[]
  onLocale: (locale: Locale) => void
  onSceneWidgetVisible: (visible: boolean) => void
  onOpenMediaFolder: () => void
  onSaveProfile: (name: string, asNew?: boolean) => void
  onLoadProfile: (id: string) => void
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
  activeProfileName,
  profiles,
  onLocale,
  onSceneWidgetVisible,
  onOpenMediaFolder,
  onSaveProfile,
  onLoadProfile,
  onDeleteProfile,
  onClose,
}: OptionsPanelProps) {
  const { t } = useI18n()
  const [profileName, setProfileName] = useState(activeProfileName || '')

  useEffect(() => {
    if (open) setProfileName(activeProfileName || '')
  }, [open, activeProfileName])

  if (!open) return null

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

        <div className="modal__field">
          <span>{t('mediaFolder')}</span>
          <button type="button" className="modal__btn" onClick={onOpenMediaFolder}>
            {t('openMediaFolder')}
          </button>
        </div>

        <div className="modal__section">
          <h3>{t('profiles')}</h3>
          <p className="modal__meta">{t('profilesHint')}</p>
          {activeProfileName ? (
            <p className="modal__meta">
              {t('activeProfile')}: {activeProfileName}
            </p>
          ) : null}

          <label className="modal__field">
            <span>{t('profileName')}</span>
            <input
              type="text"
              value={profileName}
              placeholder={t('profileNamePlaceholder')}
              onChange={(e) => setProfileName(e.target.value)}
            />
          </label>

          <div className="modal__actions">
            <button
              type="button"
              className="modal__btn"
              onClick={() => onSaveProfile(profileName.trim() || t('profileNamePlaceholder'), false)}
            >
              {t('saveProfile')}
            </button>
            <button
              type="button"
              className="modal__btn"
              onClick={() => onSaveProfile(profileName.trim() || t('profileNamePlaceholder'), true)}
            >
              {t('saveProfileAs')}
            </button>
          </div>

          {profiles.length ? (
            <ul className="profile-list">
              {profiles.map((profile) => (
                <li key={profile.id} className="profile-list__item">
                  <div>
                    <strong>{profile.name}</strong>
                    {profile.updatedAt ? (
                      <span className="modal__meta">
                        {new Date(profile.updatedAt).toLocaleString()}
                      </span>
                    ) : null}
                  </div>
                  <div className="profile-list__actions">
                    <button type="button" onClick={() => onLoadProfile(profile.id)}>
                      {t('loadProfile')}
                    </button>
                    <button type="button" onClick={() => onDeleteProfile(profile.id)}>
                      {t('deleteProfile')}
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="modal__meta">{t('profilesEmpty')}</p>
          )}
        </div>

        <p className="modal__meta">v{appVersion}</p>
      </div>
    </div>
  )
}
