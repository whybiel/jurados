const scoreFormatter = new Intl.NumberFormat('pt-BR', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

export function formatScore(score: number): string {
  return scoreFormatter.format(score)
}
