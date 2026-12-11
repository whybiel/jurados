import { applyCanonicalCriterion } from '../../modules/voting/constants/eventCriteria'
import { isEvaluatorProfileId } from '../../modules/voting/constants/evaluatorProfiles'
import { isRetiredDoubtPrompt } from '../../modules/voting/constants/promptRubric'
import type { Criterion, Group, InputKind, ScoringRule, Voting, VotingResults } from '../../modules/voting/types/voting'
import type { CriterionQuestionRow, CriterionRow, GroupRow, VotingRow } from './types'

const INPUT_KINDS = new Set<InputKind>(['score', 'rubric', 'attendance', 'questions'])

function mapInputKind(value: string | null | undefined): InputKind {
  return value && INPUT_KINDS.has(value as InputKind) ? (value as InputKind) : 'score'
}

function formatDateTimeLabel(value: string | null): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value

  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  return `${day}/${month}/${year} · ${hours}:${minutes}`
}

function formatPosition(position: number): string {
  return String(position).padStart(2, '0')
}

export function mapVotingRow(
  row: VotingRow,
  counts: { groupCount?: number; criterionCount?: number; juryCount?: number; completedJuryCount?: number } = {},
): Voting {
  return {
    id: row.slug || row.id,
    code: row.code,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    status: row.status,
    entryLabel: row.entry_label,
    groupCount: counts.groupCount ?? 0,
    criterionCount: counts.criterionCount ?? 0,
    juryCount: counts.juryCount ?? 0,
    completedJuryCount: counts.completedJuryCount ?? 0,
    startsAt: formatDateTimeLabel(row.starts_at),
    endsAt: formatDateTimeLabel(row.ends_at),
    accessMode: row.access_mode,
    shortCode: row.short_code ?? '',
    bancaMinRaters: row.banca_min_raters ?? 3,
    copilotMinRaters: row.copilot_min_raters ?? 2,
  }
}

export function mapGroupRow(row: GroupRow): Group {
  return {
    id: row.id,
    position: formatPosition(row.position),
    name: row.name,
    tagline: row.tagline,
    modality: row.modality,
    color: row.color,
    isActive: row.is_active,
  }
}

export function mapCriterionRow(
  row: CriterionRow & { criterion_questions?: CriterionQuestionRow[] | null },
): Criterion {
  const questions = [...(row.criterion_questions ?? [])]
    .filter((question) => !isRetiredDoubtPrompt(question.prompt))
    .sort((left, right) => left.position - right.position)
    .map((question) => ({
      id: question.id,
      prompt: question.prompt,
      weight: Number(question.weight),
      position: question.position,
    }))

  return applyCanonicalCriterion({
    id: row.id,
    name: row.name,
    description: row.description,
    weight: Number(row.weight),
    evaluatorProfile: isEvaluatorProfileId(row.evaluator_profile) ? row.evaluator_profile : 'banca',
    inputKind: mapInputKind(row.input_kind),
    questions,
  })
}

export function mapScoringRuleFromVoting(row: Pick<VotingRow, 'score_scale' | 'score_interval' | 'score_calculation'>): ScoringRule {
  return {
    scale: row.score_scale,
    interval: row.score_interval,
    calculation: row.score_calculation,
  }
}

export function createSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function emptyVotingResults(groupCount = 0): VotingResults {
  return {
    finishedJuryCount: 0,
    totalJuryCount: 0,
    receivedEvaluationCount: 0,
    groupCount,
    ranking: [],
    juryProgress: [],
    hiddenJuryCount: 0,
    closingNotice: '',
    isProvisional: true,
    baseBancaCount: 0,
    baseMentorCount: 0,
    baseManagerCount: 0,
    bancaMinRaters: 3,
    copilotMinRaters: 2,
    minimumsRelaxed: false,
  }
}
