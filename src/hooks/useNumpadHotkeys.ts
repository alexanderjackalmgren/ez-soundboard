import { useEffect } from 'react'

/** Map KeyboardEvent to a stable numpad/control key id used by pads. */
export function eventToHotkey(event: KeyboardEvent): string | null {
  if (event.code.startsWith('Numpad')) {
    const map: Record<string, string> = {
      Numpad0: '0',
      Numpad1: '1',
      Numpad2: '2',
      Numpad3: '3',
      Numpad4: '4',
      Numpad5: '5',
      Numpad6: '6',
      Numpad7: '7',
      Numpad8: '8',
      Numpad9: '9',
      NumpadMultiply: '*',
      NumpadSubtract: '-',
      NumpadAdd: '+',
      NumpadDecimal: '.',
      NumpadEnter: 'Enter',
      NumpadDivide: '/',
    }
    return map[event.code] ?? null
  }
  return null
}

export function useNumpadHotkeys(onHotkey: (key: string) => void, enabled = true): void {
  useEffect(() => {
    if (!enabled) return

    const handler = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (target) {
        const tag = target.tagName
        if (tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable) return
      }

      const key = eventToHotkey(event)
      if (!key) return
      event.preventDefault()
      onHotkey(key)
    }

    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [onHotkey, enabled])
}
