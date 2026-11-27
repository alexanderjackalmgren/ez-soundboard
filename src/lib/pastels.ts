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
] as const

export type PastelColor = (typeof PASTEL_COLORS)[number]

export function isPastelColor(value: unknown): value is string {
  return typeof value === 'string' && PASTEL_COLORS.includes(value as PastelColor)
}
