import { useEffect } from 'react'
import { comboFromEvent } from '../lib/hotkeys'

/**
 * Global key handler: scene-cycle combos first, then pad combos
 * (plain keys like Numpad1 and modified like Ctrl+Numpad1).
 */
export function usePadHotkeys(
  onPadCombo: (combo: string) => boolean,
  onSceneCombo: (combo: string) => boolean,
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
      if (!combo) return

      if (onSceneCombo(combo)) {
        event.preventDefault()
        return
      }

      if (onPadCombo(combo)) {
        event.preventDefault()
      }
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onPadCombo, onSceneCombo, enabled])
}

/** Capture a key or key combo for pad / scene binding. Escape cancels. */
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
