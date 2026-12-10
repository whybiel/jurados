import clsx from 'clsx'
import { memo } from 'react'
import { SCORE_BAND_CAPTION } from '../../voting/constants/promptRubric'
import { formatImportance } from '../../voting/utils/inputKind'
import type { Criterion } from '../../voting/types/voting'
import { ScorePicker } from './ScorePicker'

interface CriterionScoreCardProps {
  criterion: Criterion
  score: number | null
  abstained: boolean
  onSelectScore: (criterionId: string, score: number) => void
  onAbstain?: (criterionId: string, abstained: boolean) => void
}

export const CriterionScoreCard = memo(function CriterionScoreCard({
  criterion,
  score,
  abstained,
  onSelectScore,
  onAbstain,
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
        value={abstained ? null : score}
        onChange={(value) => onSelectScore(criterion.id, value)}
      />
      <p className="text-fs11 text-muted">{SCORE_BAND_CAPTION}</p>
      {onAbstain ? (
        <button
          type="button"
          aria-pressed={abstained}
          onClick={() => onAbstain(criterion.id, !abstained)}
          className={clsx(
            'rounded-control border px-3 py-2 text-fs12 font-semibold',
            abstained ? 'border-brand bg-brand/5 text-brand-dark' : 'border-line text-ink',
          )}
        >
          Não acompanhei
        </button>
      ) : null}
    </li>
  )
})
