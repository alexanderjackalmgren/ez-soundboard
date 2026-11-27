import { useEffect, useState, type FormEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'

export interface ImportClipResult {
  name: string
  move: boolean
}

interface ImportClipDialogProps {
  open: boolean
  defaultName: string
  fileLabel: string
  onConfirm: (result: ImportClipResult) => void
  onCancel: () => void
}

export function ImportClipDialog({
  open,
  defaultName,
  fileLabel,
  onConfirm,
  onCancel,
}: ImportClipDialogProps) {
  const { t } = useI18n()
  const [name, setName] = useState(defaultName)
  const [move, setMove] = useState(false)

  useEffect(() => {
    if (!open) return
    setName(defaultName)
    setMove(false)
  }, [open, defaultName])

  if (!open) return null

  function submit(event: FormEvent) {
    event.preventDefault()
    onConfirm({ name: name.trim() || defaultName || 'Clip', move })
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="import-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onCancel} />
      <form className="modal__card" onSubmit={submit}>
        <header className="modal__header">
          <h2 id="import-title">{t('importTitle')}</h2>
          <button type="button" onClick={onCancel}>
            {t('close')}
          </button>
        </header>

        <p className="modal__meta">{fileLabel}</p>

        <label className="modal__field">
          <span>{t('clipName')}</span>
          <input
            type="text"
            value={name}
            autoFocus
            onChange={(e) => setName(e.target.value)}
          />
        </label>

        <label className="modal__check">
          <input type="checkbox" checked={move} onChange={(e) => setMove(e.target.checked)} />
          <span>{t('moveToMedia')}</span>
        </label>
        <p className="modal__meta">{t('moveToMediaHint')}</p>

        <div className="modal__actions">
          <button type="button" onClick={onCancel}>
            {t('cancel')}
          </button>
          <button type="submit">{t('importConfirm')}</button>
        </div>
      </form>
    </div>
  )
}
