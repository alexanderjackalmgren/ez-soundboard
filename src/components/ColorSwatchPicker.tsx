import { useEffect, useId, useRef, useState } from 'react'
import { useI18n } from '../i18n/I18nContext'
import { PASTEL_COLORS } from '../lib/pastels'

interface ColorSwatchPickerProps {
  color: string | null | undefined
  onChange: (color: string | null) => void
  label?: string
}

export function ColorSwatchPicker({ color, onChange, label }: ColorSwatchPickerProps) {
  const { t } = useI18n()
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('mousedown', onPointer)
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('mousedown', onPointer)
      window.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div className="swatch" ref={rootRef}>
      <button
        type="button"
        className={`swatch__trigger${color ? '' : ' is-empty'}`}
        style={color ? { background: color } : undefined}
        aria-label={label ?? t('pickColor')}
        aria-expanded={open}
        aria-controls={menuId}
        title={label ?? t('pickColor')}
        onClick={(e) => {
          e.stopPropagation()
          setOpen((v) => !v)
        }}
      />

      {open ? (
        <div id={menuId} className="swatch__menu" role="listbox" aria-label={t('pickColor')}>
          <button
            type="button"
            className={`swatch__option swatch__option--none${color ? '' : ' is-selected'}`}
            onClick={(e) => {
              e.stopPropagation()
              onChange(null)
              setOpen(false)
            }}
          >
            {t('clearColor')}
          </button>
          <div className="swatch__grid">
            {PASTEL_COLORS.map((swatch) => (
              <button
                key={swatch}
                type="button"
                role="option"
                aria-selected={color === swatch}
                className={`swatch__option${color === swatch ? ' is-selected' : ''}`}
                style={{ background: swatch }}
                title={swatch}
                onClick={(e) => {
                  e.stopPropagation()
                  onChange(swatch)
                  setOpen(false)
                }}
              />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  )
}
