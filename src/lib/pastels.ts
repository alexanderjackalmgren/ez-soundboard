/** Soft pastel swatches for pad / scene visual cues. */
export const PASTEL_COLORS = [
  '#FFADAD',
  '#FFC2A9',
  '#FFD6A5',
  '#FDFFB6',
  '#E4F1B4',
  '#CAFFBF',
  '#B0F2C2',
  '#9BF6FF',
  '#A0C4FF',
  '#BDB2FF',
  '#D0BFFF',
  '#FFC6FF',
  '#FFD6FF',
  '#F1C0E8',
  '#CFBAF0',
  '#A3C4F3',
  '#90DBF4',
  '#8EECF5',
  '#98F5E1',
  '#B9FBC0',
  '#FBF8CC',
  '#FDE4CF',
  '#FFCFD2',
  '#E5E5E5',
  '#FFB3BA',
  '#FFDFBA',
  '#FFFFBA',
  '#BAFFC9',
  '#BAE1FF',
  '#E0BBE4',
  '#FEC8D8',
  '#D4F1F9',
  '#C9F2C7',
  '#FFF5BA',
  '#FFD1DC',
  '#C5E1A5',
  '#B2EBF2',
  '#D1C4E9',
  '#FFE0B2',
  '#DCEDC8',
  '#F8BBD0',
  '#B3E5FC',
  '#E6EE9C',
  '#FFCCBC',
  '#C8E6C9',
  '#F0F4C3',
  '#BBDEFB',
  '#FFE082',
  '#B2DFDB',
  '#F8BBD9',
  '#C5CAE9',
  '#FFECB3',
  '#A5D6A7',
  '#CE93D8',
  '#81D4FA',
  '#FFAB91',
  '#80CBC4',
  '#F48FB1',
  '#9FA8DA',
  '#FFE57F',
  '#80DEEA',
  '#EF9A9A',
  '#A5D6FF',
  '#DCE775',
] as const

export type PastelColor = (typeof PASTEL_COLORS)[number]

const HEX_COLOR = /^#[0-9A-Fa-f]{6}$/

export function isPastelColor(value: unknown): value is string {
  return typeof value === 'string' && (PASTEL_COLORS.includes(value as PastelColor) || HEX_COLOR.test(value))
}

function shuffleInPlace<T>(items: T[]): T[] {
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    const tmp = items[i]!
    items[i] = items[j]!
    items[j] = tmp
  }
  return items
}

function hslToHex(h: number, s: number, l: number): string {
  const sat = s / 100
  const light = l / 100
  const c = (1 - Math.abs(2 * light - 1)) * sat
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1))
  const m = light - c / 2
  let r = 0
  let g = 0
  let b = 0
  if (h < 60) {
    r = c
    g = x
  } else if (h < 120) {
    r = x
    g = c
  } else if (h < 180) {
    g = c
    b = x
  } else if (h < 240) {
    g = x
    b = c
  } else if (h < 300) {
    r = x
    b = c
  } else {
    r = c
    b = x
  }
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, '0')
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase()
}

/** Extra pastels beyond the curated list, spaced around the hue wheel. */
function synthesizePastels(count: number, used: Set<string>): string[] {
  const out: string[] = []
  let hue = Math.random() * 360
  const step = 137.508
  let guard = 0
  while (out.length < count && guard < count * 20) {
    guard += 1
    hue = (hue + step) % 360
    const sat = 48 + (out.length % 6) * 4
    const light = 74 + (out.length % 5) * 2
    const hex = hslToHex(hue, sat, light)
    if (used.has(hex)) continue
    used.add(hex)
    out.push(hex)
  }
  return out
}

/**
 * Unique pastel colors for one scene.
 * Colors may repeat across scenes; never within the returned list.
 */
export function uniqueRandomPastels(count: number): string[] {
  if (count <= 0) return []
  const pool = shuffleInPlace([...PASTEL_COLORS])
  const used = new Set<string>()
  const picked: string[] = []

  for (const color of pool) {
    if (picked.length >= count) break
    if (used.has(color)) continue
    used.add(color)
    picked.push(color)
  }

  if (picked.length < count) {
    picked.push(...synthesizePastels(count - picked.length, used))
  }

  return picked.slice(0, count)
}
