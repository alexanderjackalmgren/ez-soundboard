import { useI18n } from '../i18n/I18nContext'

interface MediaFolderRequiredDialogProps {
  open: boolean
  onChoose: () => void
  onCancel: () => void
}

export function MediaFolderRequiredDialog({
  open,
  onChoose,
  onCancel,
}: MediaFolderRequiredDialogProps) {
  const { t } = useI18n()
  if (!open) return null

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="media-setup-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onCancel} />
      <div className="modal__card">
        <header className="modal__header">
          <h2 id="media-setup-title">{t('mediaFolderRequiredTitle')}</h2>
          <button type="button" onClick={onCancel}>
            {t('close')}
          </button>
        </header>

        <p className="modal__meta">{t('mediaFolderRequiredBody')}</p>

        <div className="modal__actions">
          <button type="button" onClick={onCancel}>
            {t('cancel')}
          </button>
          <button type="button" onClick={onChoose}>
            {t('chooseMediaFolder')}
          </button>
        </div>
      </div>
    </div>
  )
}
