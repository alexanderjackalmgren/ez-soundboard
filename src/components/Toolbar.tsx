import { useEffect, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import type { ProfileInfo } from '../types/soundboard'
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
  onSaveProfile: (name: string) => void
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
  onSaveProfile,
  onLoadProfile,
}: ToolbarProps) {
  const { t } = useI18n()
  const [selectedId, setSelectedId] = useState(activeProfileId || '')
  const [saveName, setSaveName] = useState(activeProfileName || '')

  useEffect(() => {
    setSelectedId(activeProfileId || '')
  }, [activeProfileId])

  useEffect(() => {
    setSaveName(activeProfileName || '')
  }, [activeProfileName])

  return (
    <header className="toolbar">
      <div className="toolbar__brand">
        <h1>{t('appName')}</h1>
        <span className="toolbar__version">v{appVersion}</span>
      </div>

      <div className="toolbar__actions">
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
          <input
            className="toolbar__profile-name"
            type="text"
            value={saveName}
            placeholder={t('profileNamePlaceholder')}
            aria-label={t('profileName')}
            onChange={(e) => setSaveName(e.target.value)}
          />
          <button
            type="button"
            onClick={() => onSaveProfile(saveName.trim() || t('profileNamePlaceholder'))}
          >
            {t('saveProfile')}
          </button>
        </div>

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
  )
}
