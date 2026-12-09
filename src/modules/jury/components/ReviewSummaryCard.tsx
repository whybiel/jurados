import { Card } from '../../../global/components/Card'
import { formatScore } from '../../../global/utils/formatScore'
import type { Criterion } from '../../voting/types/voting'
import { MAX_SCORE, type ScoresByCriterion } from '../types/jury'

interface ReviewSummaryCardProps {
  groupName: string
  criteria: Criterion[]
  scores: ScoresByCriterion
  averageScore: number
}

export function ReviewSummaryCard({ groupName, criteria, scores, averageScore }: ReviewSummaryCardProps) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <h2 className="text-fs18 font-semibold text-ink">{groupName}</h2>

      <ul className="flex flex-col gap-4">
        {criteria.map((criterion) => (
          <li key={criterion.id} className="flex items-center justify-between">
            <span className="text-fs13 font-medium text-ink">{criterion.name}</span>
            <span className="flex items-baseline gap-[10px]">
              <span className="w-[18px] text-right text-fs15 font-bold text-ink">{scores[criterion.id] ?? '—'}</span>
              <span className="text-fs11 text-muted">/ {MAX_SCORE}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between border-t border-line pt-4">
        <span className="flex flex-col">
          <span className="text-fs13 font-medium text-ink">Sua média</span>
          <span className="text-fs11 text-muted">A nota oficial soma os três perfis</span>
        </span>
        <span className="text-fs25 font-bold text-brand">{formatScore(averageScore)}</span>
      </div>
    </Card>
  )
}
