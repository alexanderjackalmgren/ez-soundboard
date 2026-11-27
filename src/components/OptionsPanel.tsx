import { LOCALES, type Locale } from '../i18n/locales'
import { useI18n } from '../i18n/I18nContext'

interface OptionsPanelProps {
  open: boolean
  locale: Locale
  appVersion: string
  rows: number
  cols: number
  sceneWidgetVisible: boolean
  onLocale: (locale: Locale) => void
  onSceneWidgetVisible: (visible: boolean) => void
  onClose: () => void
}

export function OptionsPanel({
  open,
  locale,
  appVersion,
  rows,
  cols,
  sceneWidgetVisible,
  onLocale,
  onSceneWidgetVisible,
  onClose,
}: OptionsPanelProps) {
  const { t } = useI18n()
  if (!open) return null

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="options-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onClose} />
      <div className="modal__card">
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

        <p className="modal__meta">v{appVersion}</p>
      </div>
    </div>
  )
}
