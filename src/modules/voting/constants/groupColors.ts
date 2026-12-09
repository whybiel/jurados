/** Paleta padrão para grupos — cada cor é visualmente distinta. */
export const GROUP_COLOR_PALETTE = [
  '#FF0078',
  '#3B82F6',
  '#10B981',
  '#F59E0B',
  '#8B5CF6',
  '#EF4444',
  '#06B6D4',
  '#EC4899',
  '#84CC16',
  '#F97316',
  '#6366F1',
  '#14B8A6',
] as const

export type GroupColor = (typeof GROUP_COLOR_PALETTE)[number]

export function getDefaultGroupColor(index: number): GroupColor {
  return GROUP_COLOR_PALETTE[index % GROUP_COLOR_PALETTE.length]
}

export function getNextAvailableGroupColor(usedColors: string[]): GroupColor {
  const used = new Set(usedColors.map((color) => color.toLowerCase()))
  return GROUP_COLOR_PALETTE.find((color) => !used.has(color.toLowerCase())) ?? getDefaultGroupColor(usedColors.length)
}

export function getSuggestedGroupColor(usedColors: string[]): GroupColor {
  return getNextAvailableGroupColor(usedColors)
}
