import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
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
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 })
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const menuId = useId()

  useLayoutEffect(() => {
    if (!open || !triggerRef.current) return
    const rect = triggerRef.current.getBoundingClientRect()
    const menuWidth = 184
    const left = Math.min(rect.left, window.innerWidth - menuWidth - 8)
    const top = Math.min(rect.bottom + 6, window.innerHeight - 220)
    setMenuPos({ top: Math.max(8, top), left: Math.max(8, left) })
  }, [open])

  useEffect(() => {
    if (!open) return
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target)) return
      if (menuRef.current?.contains(target)) return
      setOpen(false)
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
        ref={triggerRef}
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

      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              className="swatch__menu swatch__menu--portal"
              role="listbox"
              aria-label={t('pickColor')}
              style={{ top: menuPos.top, left: menuPos.left }}
              onMouseDown={(e) => e.stopPropagation()}
            >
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
            </div>,
            document.body,
          )
        : null}
    </div>
  )
}
