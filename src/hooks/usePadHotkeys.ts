import { useEffect } from 'react'
import { keyCodeFromEvent } from '../lib/hotkeys'

export function usePadHotkeys(
  onHotkey: (code: string) => boolean,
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

      const code = keyCodeFromEvent(event)
      if (!code) return
      const handled = onHotkey(code)
      if (handled) event.preventDefault()
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onHotkey, enabled])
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
