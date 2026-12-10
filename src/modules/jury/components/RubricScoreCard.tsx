import { memo } from 'react'
import { TextArea } from '../../../global/components/TextArea'
import { PROMPT_RUBRIC, SCORE_BAND_CAPTION } from '../../voting/constants/promptRubric'
import { formatImportance } from '../../voting/utils/inputKind'
import type { Criterion } from '../../voting/types/voting'
import type { CriterionDraft } from '../types/jury'
import { ScorePicker } from './ScorePicker'

interface RubricScoreCardProps {
  criterion: Criterion
  draft: CriterionDraft
  onItemScore: (criterionId: string, itemKey: string, score: number) => void
  onPromptText: (criterionId: string, promptText: string) => void
  onJustification: (criterionId: string, justification: string) => void
}

export const RubricScoreCard = memo(function RubricScoreCard({
  criterion,
  draft,
  onItemScore,
  onPromptText,
  onJustification,
}: RubricScoreCardProps) {
  return (
    <li className="flex flex-col gap-4 rounded-card border border-line bg-white p-[16px]">
      <div className="flex items-start justify-between gap-3">
        <h2 className="text-fs14 font-semibold text-ink">{criterion.name}</h2>
        <span className="text-fs11 text-muted">{formatImportance(criterion.weight)}</span>
      </div>
      <p className="text-fs11 text-muted">{criterion.description}</p>
      <TextArea
        label="Prompt do grupo"
        rows={5}
        value={draft.promptText}
        onChange={(event) => onPromptText(criterion.id, event.target.value)}
        placeholder="Cole aqui o prompt usado pelo grupo."
      />
      <p className="text-fs11 text-muted">{SCORE_BAND_CAPTION}</p>
      <ul className="flex flex-col gap-4">
        {PROMPT_RUBRIC.map((dimension) => (
          <li key={dimension.key} className="flex flex-col gap-2">
            <p className="text-fs13 font-semibold text-ink">{dimension.label}</p>
            <ScorePicker
              label={dimension.label}
              value={draft.items[dimension.key] ?? null}
              onChange={(score) => onItemScore(criterion.id, dimension.key, score)}
            />
          </li>
        ))}
      </ul>
      <TextArea
        label="Justificativa"
        rows={3}
        value={draft.justification}
        onChange={(event) => onJustification(criterion.id, event.target.value)}
        placeholder="Explique a nota em uma ou duas frases."
      />
    </li>
  )
})
