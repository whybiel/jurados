import { Card } from '../../../global/components/Card'

interface ResultMetricCardProps {
  value: string
  label: string
}

export function ResultMetricCard({ value, label }: ResultMetricCardProps) {
  return (
    <Card className="flex min-w-0 flex-col gap-3 p-6">
      <p className="text-fs27 font-semibold text-ink">{value}</p>
      <p className="text-fs12 text-muted">{label}</p>
    </Card>
  )
}
