import { LOCALES, type Locale } from '../i18n/locales'
import { useI18n } from '../i18n/I18nContext'

interface OptionsPanelProps {
  open: boolean
  locale: Locale
  appVersion: string
  onLocale: (locale: Locale) => void
  onClose: () => void
}

export function OptionsPanel({ open, locale, appVersion, onLocale, onClose }: OptionsPanelProps) {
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

        <label className="modal__field">
          <span>{t('gridLayout')}</span>
          <select value="3x3" disabled>
            <option value="3x3">{t('grid3x3')}</option>
          </select>
        </label>

        <p className="modal__meta">v{appVersion}</p>
      </div>
    </div>
  )
}
