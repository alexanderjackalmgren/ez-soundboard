import { useI18n } from '../i18n/I18nContext'
import { VolumeMeter } from './VolumeMeter'

interface ToolbarProps {
  masterVolume: number
  meterLevel: number
  appVersion: string
  onMasterVolume: (value: number) => void
  onStopAll: () => void
  onOpenOptions: () => void
}

export function Toolbar({
  masterVolume,
  meterLevel,
  appVersion,
  onMasterVolume,
  onStopAll,
  onOpenOptions,
}: ToolbarProps) {
  const { t } = useI18n()

  return (
    <header className="toolbar">
      <div className="toolbar__brand">
        <h1>{t('appName')}</h1>
        <span className="toolbar__version">v{appVersion}</span>
      </div>

      <div className="toolbar__actions">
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
