import { useEffect } from 'react'
import { comboFromEvent, keyCodeFromEvent } from '../lib/hotkeys'

export function usePadHotkeys(
  onHotkey: (code: string) => boolean,
  onCombo: (combo: string) => boolean,
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled) return

    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return
      }

      const combo = comboFromEvent(event)
      if (combo && onCombo(combo)) {
        event.preventDefault()
        return
      }

      const code = keyCodeFromEvent(event)
      if (!code) return
      // Skip plain key trigger when modifiers are held (combo territory)
      if (event.altKey || event.ctrlKey || event.metaKey) return
      const handled = onHotkey(code)
      if (handled) event.preventDefault()
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onHotkey, onCombo, enabled])
}

/** Listen for one key while binding a pad. Escape cancels. */
export function useBindCapture(
  active: boolean,
  onBind: (code: string) => void,
  onCancel: () => void,
): void {
  useEffect(() => {
    if (!active) return

    const handler = (event: KeyboardEvent) => {
      event.preventDefault()
      event.stopPropagation()
      if (event.code === 'Escape') {
        onCancel()
        return
      }
      const code = keyCodeFromEvent(event)
      if (!code) return
      onBind(code)
    }

    window.addEventListener('keydown', handler, true)
    return () => window.removeEventListener('keydown', handler, true)
  }, [active, onBind, onCancel])
}

/** Capture a key combo (modifiers + key) for scene switching. */
export function useComboCapture(
  active: boolean,
  onBind: (combo: string) => void,
  onCancel: () => void,
): void {
  useEffect(() => {
    if (!active) return

    const handler = (event: KeyboardEvent) => {
      event.preventDefault()
      event.stopPropagation()
      if (event.code === 'Escape') {
        onCancel()
        return
      }
      const combo = comboFromEvent(event)
      if (!combo) return
      onBind(combo)
    }

    window.addEventListener('keydown', handler, true)
    return () => window.removeEventListener('keydown', handler, true)
  }, [active, onBind, onCancel])
}
