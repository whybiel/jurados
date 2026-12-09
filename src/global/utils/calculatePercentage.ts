export function calculatePercentage(completed: number, total: number): number {
  return total === 0 ? 0 : Math.round((completed / total) * 100)
}
