import { useI18n } from '../i18n/I18nContext'

interface VolumeMeterProps {
  /** Instantaneous clip×master level 0–1 */
  level: number
  /** Current master fader 0–1 (shown as a marker) */
  masterVolume: number
}

function zoneClass(level: number): string {
  if (level <= 0.001) return 'meter__fill--idle'
  if (level < 0.5) return 'meter__fill--green'
  if (level < 0.8) return 'meter__fill--orange'
  return 'meter__fill--red'
}

export function VolumeMeter({ level, masterVolume }: VolumeMeterProps) {
  const { t } = useI18n()
  const pct = Math.round(level * 100)

  return (
    <div className="meter" title={`${t('volumeMeter')}: ${pct}%`}>
      <div className="meter__track" aria-hidden>
        <div className="meter__zones">
          <span className="meter__zone meter__zone--green" />
          <span className="meter__zone meter__zone--orange" />
          <span className="meter__zone meter__zone--red" />
        </div>
        <div
          className={`meter__fill ${zoneClass(level)}`}
          style={{ width: `${Math.max(level * 100, level > 0 ? 4 : 0)}%` }}
        />
        <div className="meter__master-mark" style={{ left: `${masterVolume * 100}%` }} />
      </div>
      <span className="meter__label">{t('volumeMeter')}</span>
    </div>
  )
}
