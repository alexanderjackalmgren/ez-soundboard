import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { useI18n } from '../i18n/I18nContext'

interface ProfileNameDialogProps {
  open: boolean
  title: string
  defaultName: string
  onConfirm: (name: string) => void
  onCancel: () => void
}

export function ProfileNameDialog({
  open,
  title,
  defaultName,
  onConfirm,
  onCancel,
}: ProfileNameDialogProps) {
  const { t } = useI18n()
  const [name, setName] = useState(defaultName)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    setName(defaultName)
    const id = window.setTimeout(() => {
      inputRef.current?.focus()
      inputRef.current?.select()
    }, 0)
    return () => window.clearTimeout(id)
  }, [open, defaultName])

  if (!open) return null

  function submit(event: FormEvent) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onConfirm(trimmed)
  }

  return (
    <div className="modal" role="dialog" aria-modal="true" aria-labelledby="profile-name-title">
      <button type="button" className="modal__backdrop" aria-label={t('close')} onClick={onCancel} />
      <form className="modal__card" onSubmit={submit}>
        <header className="modal__header">
          <h2 id="profile-name-title">{title}</h2>
          <button type="button" onClick={onCancel}>
            {t('close')}
          </button>
        </header>

        <label className="modal__field">
          <span>{t('profileName')}</span>
          <input
            ref={inputRef}
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t('profileNamePlaceholder')}
            autoComplete="off"
          />
        </label>

        <div className="modal__actions">
          <button type="submit" className="modal__btn" disabled={!name.trim()}>
            {t('saveProfile')}
          </button>
          <button type="button" className="modal__btn" onClick={onCancel}>
            {t('cancel')}
          </button>
        </div>
      </form>
    </div>
  )
}
