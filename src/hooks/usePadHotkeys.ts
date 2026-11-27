import { useEffect } from 'react'
import { comboFromEvent } from '../lib/hotkeys'

/**
 * In-window key handler: scene-cycle combos first, then pad combos.
 * Range inputs are blurred so focus does not swallow pad triggers.
 */
export function usePadHotkeys(
  onPadCombo: (combo: string) => boolean,
  onSceneCombo: (combo: string) => boolean,
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled) return

    const blurRange = (event: Event) => {
      const target = event.target as HTMLElement | null
      if (target?.tagName === 'INPUT' && (target as HTMLInputElement).type === 'range') {
        target.blur()
      }
    }

    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'TEXTAREA' || target.isContentEditable) return
        if (tag === 'INPUT') {
          const input = target as HTMLInputElement
          if (input.type === 'range') {
            input.blur()
          } else {
            return
          }
        }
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
    window.addEventListener('pointerup', blurRange, true)
    return () => {
      window.removeEventListener('keydown', handler)
      window.removeEventListener('pointerup', blurRange, true)
    }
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

/** Listen for global (OS-level) hotkeys forwarded from the Electron main process. */
export function useGlobalHotkeyBridge(
  onPadCombo: (combo: string) => boolean,
  onSceneCombo: (combo: string) => boolean,
  enabled = true,
): void {
  useEffect(() => {
    if (!enabled || !window.ezApi?.onGlobalHotkey) return
    return window.ezApi.onGlobalHotkey((payload) => {
      if (payload.type === 'scene') onSceneCombo(payload.combo)
      else onPadCombo(payload.combo)
    })
  }, [onPadCombo, onSceneCombo, enabled])
}
