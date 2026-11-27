import { useEffect, useState } from 'react'
import { LOCALES, type Locale } from '../i18n/locales'
import { useI18n } from '../i18n/I18nContext'
import type { MediaPathInfo, ProfileInfo } from '../types/soundboard'

interface OptionsPanelProps {
  open: boolean
  locale: Locale
  appVersion: string
  rows: number
  cols: number
  sceneWidgetVisible: boolean
  sceneWidgetExtended: boolean
  mediaInfo: MediaPathInfo | null
  profiles: ProfileInfo[]
  onLocale: (locale: Locale) => void
  onSceneWidgetVisible: (visible: boolean) => void
  onSceneWidgetExtended: (extended: boolean) => void
  onOpenMediaFolder: () => void
  onPickMediaFolder: () => void
  onResetMediaFolder: () => void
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
  sceneWidgetExtended,
  mediaInfo,
  profiles,
  onLocale,
  onSceneWidgetVisible,
  onSceneWidgetExtended,
  onOpenMediaFolder,
  onPickMediaFolder,
  onResetMediaFolder,
  onDeleteProfile,
  onClose,
}: OptionsPanelProps) {
  const { t } = useI18n()
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  useEffect(() => {
    if (!open) setConfirmDeleteId(null)
  }, [open])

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

        <label className="modal__check">
          <input
            type="checkbox"
            checked={sceneWidgetExtended}
            disabled={!sceneWidgetVisible}
            onChange={(e) => onSceneWidgetExtended(e.target.checked)}
          />
          <span>{t('sceneWidgetExtended')}</span>
        </label>
        <p className="modal__meta">{t('sceneWidgetExtendedHint')}</p>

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
          <h3>{t('profiles')}</h3>
          <p className="modal__meta">{t('profilesManageHint')}</p>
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
                    {confirmDeleteId === profile.id ? (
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
                      <button type="button" onClick={() => setConfirmDeleteId(profile.id)}>
                        {t('deleteProfile')}
                      </button>
                    )}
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
