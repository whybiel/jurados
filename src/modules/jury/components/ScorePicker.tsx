import clsx from 'clsx'
import { memo } from 'react'
import { MAX_SCORE, MIN_SCORE } from '../types/jury'

const SCORE_OPTIONS = Array.from({ length: MAX_SCORE - MIN_SCORE + 1 }, (_, index) => MIN_SCORE + index)

interface ScorePickerProps {
  label: string
  value: number | null
  onChange: (score: number) => void
}

export const ScorePicker = memo(function ScorePicker({ label, value, onChange }: ScorePickerProps) {
  return (
    <div role="radiogroup" aria-label={label} className="grid grid-cols-5 gap-2">
      {SCORE_OPTIONS.map((option) => {
        const isSelected = value === option
        return (
          <button
            key={option}
            type="button"
            role="radio"
            aria-checked={isSelected}
            onClick={() => onChange(option)}
            className={clsx(
              'flex h-11 items-center justify-center rounded-control text-fs15 font-semibold transition-colors',
              isSelected ? 'bg-brand text-white' : 'bg-neutral-soft text-ink hover:bg-line',
            )}
          >
            {option}
          </button>
        )
      })}
    </div>
  )
})
