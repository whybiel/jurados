import { Card } from '../../../global/components/Card'
import { formatScore } from '../../../global/utils/formatScore'
import type { Criterion } from '../../voting/types/voting'
import { criterionDraftScore } from '../services/juryHelpers'
import { MAX_SCORE, type DraftByCriterion } from '../types/jury'

interface ReviewSummaryCardProps {
  groupName: string
  criteria: Criterion[]
  drafts: DraftByCriterion
  averageScore: number
}

export function ReviewSummaryCard({ groupName, criteria, drafts, averageScore }: ReviewSummaryCardProps) {
  return (
    <Card className="flex flex-col gap-4 p-5">
      <h2 className="text-fs18 font-semibold text-ink">{groupName}</h2>

      <ul className="flex flex-col gap-4">
        {criteria.map((criterion) => {
          const draft = drafts[criterion.id]
          const score = criterionDraftScore(criterion, draft)
          return (
            <li key={criterion.id} className="flex items-center justify-between gap-3">
              <span className="text-fs13 font-medium text-ink">{criterion.name}</span>
              {draft?.abstained ? (
                <span className="text-fs12 text-muted">Não acompanhei</span>
              ) : (
                <span className="flex items-baseline gap-[10px]">
                  <span className="text-right text-fs15 font-bold text-ink">{score ?? '—'}</span>
                  <span className="text-fs11 text-muted">/ {MAX_SCORE}</span>
                </span>
              )}
            </li>
          )
        })}
      </ul>

      <div className="flex items-center justify-between border-t border-line pt-4">
        <span className="flex flex-col">
          <span className="text-fs13 font-medium text-ink">Sua média</span>
          <span className="text-fs11 text-muted">A pontuação final reúne a Banca, os Mentores e a Banca de Dúvidas</span>
        </span>
        <span className="text-fs25 font-bold text-brand">{formatScore(averageScore)}</span>
      </div>
    </Card>
  )
}
