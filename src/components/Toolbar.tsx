import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import type { ProfileInfo } from '../types/soundboard'
import { ProfileNameDialog } from './ProfileNameDialog'
import { VolumeMeter } from './VolumeMeter'

interface ToolbarProps {
  masterVolume: number
  meterLevel: number
  appVersion: string
  profiles: ProfileInfo[]
  activeProfileId?: string | null
  activeProfileName?: string | null
  onMasterVolume: (value: number) => void
  onStopAll: () => void
  onOpenOptions: () => void
  onOpenDiscord: () => void
  onOpenGrabber: () => void
  onSaveProfile: (name: string) => void
  onNewProfile: (name: string) => void
  onLoadProfile: (id: string) => void
}

export function Toolbar({
  masterVolume,
  meterLevel,
  appVersion,
  profiles,
  activeProfileId,
  activeProfileName,
  onMasterVolume,
  onStopAll,
  onOpenOptions,
  onOpenDiscord,
  onOpenGrabber,
  onSaveProfile,
  onNewProfile,
  onLoadProfile,
}: ToolbarProps) {
  const { t } = useI18n()
  const [selectedId, setSelectedId] = useState(activeProfileId || '')
  const [nameDialog, setNameDialog] = useState<'save' | 'new' | null>(null)

  useEffect(() => {
    setSelectedId(activeProfileId || '')
  }, [activeProfileId])

  const dialogDefaultName =
    nameDialog === 'save'
      ? (activeProfileName && activeProfileName.trim()) || t('profileNamePlaceholder')
      : t('profileNamePlaceholder')

  return (
    <>
      <header className="toolbar">
        <div className="toolbar__brand">
          <h1>{t('appName')}</h1>
          <span className="toolbar__version">v{appVersion}</span>
        </div>

        <div className="toolbar__profiles">
          <select
            className="toolbar__profile-select"
            value={selectedId}
            aria-label={t('profiles')}
            onChange={(e) => setSelectedId(e.target.value)}
          >
            <option value="">{t('profileSelect')}</option>
            {profiles.map((profile) => (
              <option key={profile.id} value={profile.id}>
                {profile.name}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={!selectedId}
            onClick={() => selectedId && onLoadProfile(selectedId)}
          >
            {t('loadProfile')}
          </button>
          <button type="button" onClick={() => setNameDialog('save')}>
            {t('saveProfile')}
          </button>
          <button type="button" onClick={() => setNameDialog('new')}>
            {t('newProfile')}
          </button>
        </div>

        <div className="toolbar__actions">
          <button type="button" onClick={onOpenGrabber}>
            {t('soundGrabber')}
          </button>
          <button type="button" onClick={onOpenDiscord}>
            {t('discordConnect')}
          </button>
          <button type="button" onClick={onOpenOptions}>
            {t('options')}
          </button>
          <button type="button" className="toolbar__stop" onClick={onStopAll}>
            {t('stopAll')}
          </button>
          <div className="toolbar__volume-block">
            <label className="toolbar__master">
              <span>
                {t('master')} {Math.round(masterVolume * 100)}%
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={masterVolume}
                onChange={(e) => onMasterVolume(Number(e.target.value))}
              />
            </label>
            <VolumeMeter level={meterLevel} masterVolume={masterVolume} />
          </div>
        </div>
      </header>

      <ProfileNameDialog
        open={nameDialog !== null}
        title={nameDialog === 'new' ? t('newProfile') : t('saveProfile')}
        defaultName={dialogDefaultName}
        onCancel={() => setNameDialog(null)}
        onConfirm={(name) => {
          if (nameDialog === 'new') onNewProfile(name)
          else onSaveProfile(name)
          setNameDialog(null)
        }}
      />
    </>
  )
}
