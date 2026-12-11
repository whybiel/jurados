import { memo } from 'react'
import { SCORE_BAND_CAPTION } from '../../voting/constants/promptRubric'
import { formatImportance } from '../../voting/utils/inputKind'
import type { Criterion } from '../../voting/types/voting'
import { ScorePicker } from './ScorePicker'

interface CriterionScoreCardProps {
  criterion: Criterion
  score: number | null
  onSelectScore: (criterionId: string, score: number) => void
}

export const CriterionScoreCard = memo(function CriterionScoreCard({
  criterion,
  score,
  onSelectScore,
}: CriterionScoreCardProps) {
  return (
    <li className="flex flex-col gap-3 rounded-card border border-line bg-white p-[16px]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-fs14 font-semibold text-ink">{criterion.name}</h2>
        <span className="text-fs11 text-muted">{formatImportance(criterion.weight)}</span>
      </div>
      <p className="text-fs11 text-muted">{criterion.description}</p>
      <ScorePicker
        label={`Nota de ${criterion.name}`}
        value={score}
        onChange={(value) => onSelectScore(criterion.id, value)}
      />
      <p className="text-fs11 text-muted">{SCORE_BAND_CAPTION}</p>
    </li>
  )
})
