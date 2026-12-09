import { Card } from '../../../global/components/Card'
import type { VotingStat } from '../types/admin'

export function StatCard({ value, label, hint }: Omit<VotingStat, 'id'>) {
  return (
    <Card className="flex min-w-0 flex-1 flex-col gap-3 px-6 py-5">
      <p className="text-fs30 font-semibold text-ink">{value}</p>
      <p className="text-fs13 font-medium text-ink">{label}</p>
      <p className="text-fs11 text-muted">{hint}</p>
    </Card>
  )
}
