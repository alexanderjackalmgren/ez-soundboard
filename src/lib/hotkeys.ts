/** Stable key ids (KeyboardEvent.code) + display labels for pad / scene bindings. */

const NUMPAD_LABELS: Record<string, string> = {
  Numpad0: 'Num0',
  Numpad1: 'Num1',
  Numpad2: 'Num2',
  Numpad3: 'Num3',
  Numpad4: 'Num4',
  Numpad5: 'Num5',
  Numpad6: 'Num6',
  Numpad7: 'Num7',
  Numpad8: 'Num8',
  Numpad9: 'Num9',
  NumpadMultiply: 'Num*',
  NumpadSubtract: 'Num-',
  NumpadAdd: 'Num+',
  NumpadDecimal: 'Num.',
  NumpadEnter: 'NumEnter',
  NumpadDivide: 'Num/',
}

/** Legacy short numpad labels from v0.1 boards → event.code */
const LEGACY_NUMPAD: Record<string, string> = {
  '0': 'Numpad0',
  '1': 'Numpad1',
  '2': 'Numpad2',
  '3': 'Numpad3',
  '4': 'Numpad4',
  '5': 'Numpad5',
  '6': 'Numpad6',
  '7': 'Numpad7',
  '8': 'Numpad8',
  '9': 'Numpad9',
  '*': 'NumpadMultiply',
  '-': 'NumpadSubtract',
  '+': 'NumpadAdd',
  '.': 'NumpadDecimal',
  Enter: 'NumpadEnter',
  '/': 'NumpadDivide',
}

const BLOCKED_CODES = new Set([
  'Tab',
  'Escape',
  'MetaLeft',
  'MetaRight',
  'ControlLeft',
  'ControlRight',
  'AltLeft',
  'AltRight',
  'ShiftLeft',
  'ShiftRight',
  'CapsLock',
  'ContextMenu',
])

export function normalizeHotkey(raw: string | null | undefined): string | null {
  if (!raw) return null
  // Combo: "Ctrl+Alt+Numpad1" or legacy single "7"
  const parts = raw.split('+').filter(Boolean)
  if (!parts.length) return null
  const keyPart = parts[parts.length - 1]
  const mods = parts.slice(0, -1).filter((p) => p === 'Ctrl' || p === 'Alt' || p === 'Shift')
  const key = LEGACY_NUMPAD[keyPart] ?? keyPart
  return [...mods, key].join('+')
}

export function formatHotkey(code: string | null | undefined): string {
  if (!code) return '—'
  const normalized = normalizeHotkey(code) ?? code
  if (NUMPAD_LABELS[normalized]) return NUMPAD_LABELS[normalized]
  if (normalized.startsWith('Key') && normalized.length === 4) return normalized.slice(3)
  if (normalized.startsWith('Digit') && normalized.length === 6) return normalized.slice(5)
  if (normalized.startsWith('Arrow')) return normalized.replace('Arrow', '')
  if (normalized === 'Space') return 'Space'
  return normalized
}

/** Map a keydown event to a bindable code, or null if unsuitable. */
export function keyCodeFromEvent(event: KeyboardEvent): string | null {
  if (BLOCKED_CODES.has(event.code)) return null
  if (!event.code) return null
  return event.code
}

function modifierParts(event: KeyboardEvent): string[] {
  const parts: string[] = []
  if (event.altKey) parts.push('Alt')
  if (event.ctrlKey || event.metaKey) parts.push('Ctrl')
  if (event.shiftKey) parts.push('Shift')
  return parts
}

/** Build combo string e.g. "Ctrl+Shift+Digit1". Requires a non-modifier key. */
export function comboFromEvent(event: KeyboardEvent): string | null {
  const key = keyCodeFromEvent(event)
  if (!key) return null
  const mods = modifierParts(event)
  return [...mods, key].join('+')
}

export function formatCombo(combo: string | null | undefined): string {
  if (!combo) return '—'
  return combo
    .split('+')
    .map((part) => {
      if (part === 'Ctrl' || part === 'Alt' || part === 'Shift') return part
      return formatHotkey(part)
    })
    .join('+')
}

export function eventMatchesCombo(event: KeyboardEvent, combo: string): boolean {
  const current = comboFromEvent(event)
  return Boolean(current && current === combo)
}

export const DEFAULT_3X3_HOTKEYS = [
  'Numpad7',
  'Numpad8',
  'Numpad9',
  'Numpad4',
  'Numpad5',
  'Numpad6',
  'Numpad1',
  'Numpad2',
  'Numpad3',
] as const
