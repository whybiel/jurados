import clsx from 'clsx'
import { memo } from 'react'
import type { Criterion } from '../../voting/types/voting'
import { MAX_SCORE, MIN_SCORE } from '../types/jury'

interface CriterionScoreCardProps {
  criterion: Criterion
  score: number | null
  onSelectScore: (criterionId: string, score: number) => void
}

const SCORE_OPTIONS = Array.from({ length: MAX_SCORE - MIN_SCORE + 1 }, (_, index) => MIN_SCORE + index)

export const CriterionScoreCard = memo(function CriterionScoreCard({
  criterion,
  score,
  onSelectScore,
}: CriterionScoreCardProps) {
  return (
    <li className="flex flex-col gap-3 rounded-card border border-line bg-white p-[16px]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-fs14 font-semibold text-ink">{criterion.name}</h2>
        <span className="text-fs11 text-muted">{criterion.weight}%</span>
      </div>
      <p className="text-fs11 text-muted">{criterion.description}</p>

      <div role="radiogroup" aria-label={`Nota de ${criterion.name}`} className="grid grid-cols-5 gap-2">
        {SCORE_OPTIONS.map((value) => {
          const isSelected = score === value
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={isSelected}
              onClick={() => onSelectScore(criterion.id, value)}
              className={clsx(
                'flex h-11 items-center justify-center rounded-control text-fs15 font-semibold transition-colors',
                isSelected ? 'bg-brand text-white' : 'bg-neutral-soft text-ink hover:bg-line',
              )}
            >
              {value}
            </button>
          )
        })}
      </div>
    </li>
  )
})
