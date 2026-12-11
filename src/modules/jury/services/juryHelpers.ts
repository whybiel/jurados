import { PROMPT_RUBRIC } from '../../voting/constants/promptRubric'
import type { Criterion } from '../../voting/types/voting'
import { MAX_SCORE, MIN_SCORE, type CriterionDraft, type DraftByCriterion, type JuryParticipant } from '../types/jury'

export const SUBMIT_EVALUATION_DELAY_MS = 1400

export function createEmptyDraft(criterion: Criterion): CriterionDraft {
  const items: Record<string, number | null> = {}
  if (criterion.inputKind === 'rubric') {
    for (const dimension of PROMPT_RUBRIC) items[dimension.key] = null
  }
  for (const question of criterion.questions) items[question.id] = null
  return {
    score: null,
    abstained: false,
    promptText: '',
    justification: '',
    items,
  }
}

export function createEmptyDrafts(criteria: Criterion[]): DraftByCriterion {
  return Object.fromEntries(criteria.map((criterion) => [criterion.id, createEmptyDraft(criterion)]))
}

export function isCriterionDraftComplete(criterion: Criterion, draft: CriterionDraft | undefined): boolean {
  if (!draft) return false
  if (criterion.inputKind === 'attendance') return draft.score != null
  if (criterion.inputKind === 'rubric') {
    const dimensionsComplete = PROMPT_RUBRIC.every((dimension) => typeof draft.items[dimension.key] === 'number')
    return dimensionsComplete && draft.justification.trim().length > 0
  }
  if (criterion.inputKind === 'questions') {
    return (
      criterion.questions.length > 0 &&
      criterion.questions.every((question) => typeof draft.items[question.id] === 'number')
    )
  }
  return draft.score != null
}

export function criterionDraftScore(criterion: Criterion, draft: CriterionDraft | undefined): number | null {
  if (!draft || draft.abstained) return null
  if (criterion.inputKind === 'rubric') {
    const values = PROMPT_RUBRIC.map((dimension) => draft.items[dimension.key])
    if (values.some((value) => typeof value !== 'number')) return null
    const mean = (values as number[]).reduce((sum, value) => sum + value, 0) / values.length
    return Number(mean.toFixed(2))
  }
  if (criterion.inputKind === 'questions') {
    if (criterion.questions.length === 0) return null
    if (criterion.questions.some((question) => typeof draft.items[question.id] !== 'number')) return null
    const totalWeight = criterion.questions.reduce((sum, question) => sum + question.weight, 0)
    if (totalWeight <= 0) return null
    const weighted = criterion.questions.reduce(
      (sum, question) => sum + (draft.items[question.id] as number) * question.weight,
      0,
    )
    return Number((weighted / totalWeight).toFixed(2))
  }
  return draft.score
}

export interface ScoreItemPayload {
  key: string
  label: string
  score: number
  weight: number
}

export interface CriterionSubmission {
  criterionId: string
  score: number | null
  abstained: boolean
  promptText: string
  justification: string
  items: ScoreItemPayload[]
}

export function toCriterionSubmission(criterion: Criterion, draft: CriterionDraft): CriterionSubmission {
  const score = criterionDraftScore(criterion, draft)
  const items: ScoreItemPayload[] = []

  if (criterion.inputKind === 'rubric') {
    for (const dimension of PROMPT_RUBRIC) {
      const value = draft.items[dimension.key]
      if (typeof value === 'number') {
        items.push({ key: dimension.key, label: dimension.label, score: value, weight: 0 })
      }
    }
  }

  if (criterion.inputKind === 'questions') {
    for (const question of criterion.questions) {
      const value = draft.items[question.id]
      if (typeof value === 'number') {
        items.push({ key: question.id, label: question.prompt, score: value, weight: question.weight })
      }
    }
  }

  return {
    criterionId: criterion.id,
    score: draft.abstained ? null : score,
    abstained: draft.abstained,
    promptText: draft.promptText.trim(),
    justification: draft.justification.trim(),
    items,
  }
}

export function isScoreInRange(score: number): boolean {
  return score >= MIN_SCORE && score <= MAX_SCORE
}

export interface UpsertJuryParticipantPayload {
  votingId: string
  fullName: string
  profile: JuryParticipant['profile']
  projectName?: string
}

export interface SubmitEvaluationPayload {
  votingId: string
  participant: JuryParticipant
  groupId: string
  submissions: CriterionSubmission[]
}

export interface SubmitGestorReviewPayload {
  votingId: string
  participant: JuryParticipant
  criterion: Criterion
  groups: { groupId: string; draft: CriterionDraft }[]
}
