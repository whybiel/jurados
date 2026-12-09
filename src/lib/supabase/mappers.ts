import { isEvaluatorProfileId } from '../../modules/voting/constants/evaluatorProfiles'
import type { Criterion, Group, ScoringRule, Voting, VotingResults } from '../../modules/voting/types/voting'
import type { CriterionRow, GroupRow, VotingRow } from './types'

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

export function mapCriterionRow(row: CriterionRow): Criterion {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    weight: Number(row.weight),
    evaluatorProfile: isEvaluatorProfileId(row.evaluator_profile) ? row.evaluator_profile : 'banca',
  }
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
  }
}
