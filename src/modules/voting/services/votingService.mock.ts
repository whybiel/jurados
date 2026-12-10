import { cachedPromise, invalidateCachedPromises } from '../../../global/utils/cachedPromise'
import type { CriterionFormData } from '../../admin/schemas/criterionFormSchema'
import type { GroupFormData } from '../../admin/schemas/groupFormSchema'
import {
  criterionSchema,
  groupSchema,
  scoringRuleSchema,
  votingResultsSchema,
  votingSchema,
} from '../schemas/votingSchemas'
import type { Criterion, Group, ScoringRule, Voting, VotingResults } from '../types/voting'
import type { EvaluatorProfileId } from '../constants/evaluatorProfiles'
import { formatEventDateTime, votingStatusForWindow } from '../utils/eventWindow'
import {
  criteriaMock,
  groupsMock,
  scoringRuleMock,
  votingResultsMock,
  votingsMock,
} from './votingMockData'

let votingsState = [...votingsMock]
let groupsState = [...groupsMock]
let criteriaState = [...criteriaMock]
let scoringRuleState = { ...scoringRuleMock }

function createSlug(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function formatPosition(index: number): string {
  return String(index + 1).padStart(2, '0')
}

export function fetchVotings(): Promise<Voting[]> {
  return cachedPromise('mock:votings', async () => votingSchema.array().parse(votingsState))
}

export function fetchVotingById(votingId: string): Promise<Voting> {
  return cachedPromise(`mock:voting:${votingId}`, async () => {
    const voting = votingsState.find((item) => item.id === votingId)
    if (!voting) {
      throw new Error(`Votação não encontrada: ${votingId}`)
    }
    return votingSchema.parse(voting)
  })
}

export function fetchVotingBySlug(slug: string): Promise<Voting> {
  return fetchVotingById(slug)
}

export function fetchGroups(votingId?: string): Promise<Group[]> {
  void votingId
  return cachedPromise('mock:groups', async () => groupSchema.array().parse(groupsState))
}

export function fetchCriteria(votingId?: string): Promise<Criterion[]> {
  void votingId
  return cachedPromise('mock:criteria', async () => criterionSchema.array().parse(criteriaState))
}

export function fetchScoringRule(votingId?: string): Promise<ScoringRule> {
  void votingId
  return cachedPromise('mock:scoring-rule', async () => scoringRuleSchema.parse(scoringRuleState))
}

let resultsState: VotingResults = structuredClone(votingResultsMock)

export function loadVotingResults(votingId?: string): Promise<VotingResults> {
  void votingId
  return Promise.resolve(votingResultsSchema.parse(resultsState))
}

export async function resetVotingResults(votingId: string): Promise<void> {
  void votingId
  resultsState = {
    ...resultsState,
    finishedJuryCount: 0,
    totalJuryCount: 0,
    receivedEvaluationCount: 0,
    ranking: resultsState.ranking.map((item) => ({ ...item, averageScore: 0 })),
    juryProgress: [],
    hiddenJuryCount: 0,
  }
  invalidateCachedPromises('mock:voting-results')
}

export function fetchVotingResults(votingId?: string): Promise<VotingResults> {
  return cachedPromise('mock:voting-results', () => loadVotingResults(votingId))
}

export async function createVoting(name: string): Promise<Voting> {
  const slug = createSlug(name) || `votacao-${Date.now()}`
  const voting: Voting = {
    id: slug,
    code: String(votingsState.length + 1).padStart(2, '0'),
    name,
    tagline: '',
    description: '',
    status: votingStatusForWindow('', ''),
    entryLabel: 'grupos',
    groupCount: 0,
    criterionCount: 0,
    juryCount: 0,
    completedJuryCount: 0,
    startsAt: '',
    endsAt: '',
    accessMode: 'Jurados com o link de acesso',
    shortCode: '',
    bancaMinRaters: 3,
    copilotMinRaters: 2,
  }
  votingsState = [voting, ...votingsState]
  return votingSchema.parse(voting)
}

export async function updateVotingSchedule(
  votingId: string,
  schedule: { name: string; description: string; startsAt: string | null; endsAt: string | null },
): Promise<void> {
  votingsState = votingsState.map((voting) =>
    voting.id === votingId
      ? {
          ...voting,
          name: schedule.name,
          description: schedule.description,
          startsAt: schedule.startsAt ? formatEventDateTime(schedule.startsAt) : '',
          endsAt: schedule.endsAt ? formatEventDateTime(schedule.endsAt) : '',
          status: votingStatusForWindow(schedule.startsAt ?? '', schedule.endsAt ?? ''),
        }
      : voting,
  )
  invalidateCachedPromises('mock:')
}

export function readVotingWindow(votingId: string): { startsAt: string; endsAt: string } | null {
  const voting = votingsState.find((item) => item.id === votingId)
  if (!voting) return null
  return { startsAt: voting.startsAt, endsAt: voting.endsAt }
}

export async function updateVotingAccessMode(votingId: string, accessMode: string): Promise<void> {
  votingsState = votingsState.map((voting) => (voting.id === votingId ? { ...voting, accessMode } : voting))
}

export async function updateScoringRule(votingId: string, rule: ScoringRule): Promise<ScoringRule> {
  void votingId
  scoringRuleState = { ...rule }
  return scoringRuleSchema.parse(scoringRuleState)
}

export async function createGroup(votingId: string, data: GroupFormData): Promise<Group> {
  void votingId
  const group: Group = {
    id: `${createSlug(data.name) || 'grupo'}-${groupsState.length + 1}`,
    position: formatPosition(groupsState.length),
    name: data.name,
    modality: '',
    tagline: '',
    color: data.color,
    isActive: true,
  }
  groupsState = [...groupsState, group]
  return groupSchema.parse(group)
}

export async function updateGroup(votingId: string, groupId: string, data: GroupFormData): Promise<Group> {
  void votingId
  groupsState = groupsState.map((group) =>
    group.id === groupId
      ? { ...group, name: data.name, color: data.color }
      : group,
  )
  const updated = groupsState.find((group) => group.id === groupId)
  if (!updated) throw new Error(`Grupo não encontrado: ${groupId}`)
  return groupSchema.parse(updated)
}

export async function createCriterion(votingId: string, data?: Partial<CriterionFormData>): Promise<Criterion> {
  void votingId
  const criterion: Criterion = {
    id: `criterio-${Date.now()}`,
    name: data?.name?.trim() || 'Novo ponto avaliado',
    description: data?.description?.trim() || 'Descreva o que será avaliado.',
    weight: data?.weight ?? 0,
    evaluatorProfile: data?.evaluatorProfile ?? 'banca',
    inputKind: 'score',
    questions: [],
  }
  criteriaState = [...criteriaState, criterion]
  return criterionSchema.parse(criterion)
}

export async function updateCriterion(
  votingId: string,
  criterionId: string,
  data: Partial<CriterionFormData>,
): Promise<Criterion> {
  void votingId
  criteriaState = criteriaState.map((criterion) =>
    criterion.id === criterionId
      ? {
          ...criterion,
          name: data.name ?? criterion.name,
          description: data.description ?? criterion.description,
          weight: data.weight ?? criterion.weight,
          evaluatorProfile: data.evaluatorProfile ?? criterion.evaluatorProfile,
        }
      : criterion,
  )
  const updated = criteriaState.find((criterion) => criterion.id === criterionId)
  if (!updated) throw new Error(`Critério não encontrado: ${criterionId}`)
  return criterionSchema.parse(updated)
}

export async function deleteCriterion(votingId: string, criterionId: string): Promise<void> {
  void votingId
  criteriaState = criteriaState.filter((criterion) => criterion.id !== criterionId)
}

export async function updateVotingEventRules(
  votingId: string,
  rules: { shortCode: string; bancaMinRaters: number; copilotMinRaters: number },
): Promise<void> {
  votingsState = votingsState.map((voting) =>
    voting.id === votingId
      ? {
          ...voting,
          shortCode: rules.shortCode,
          bancaMinRaters: rules.bancaMinRaters,
          copilotMinRaters: rules.copilotMinRaters,
        }
      : voting,
  )
  invalidateCachedPromises('mock:')
}

export async function fetchVotingByShortCode(shortCode: string): Promise<Voting | null> {
  const voting = votingsState.find((item) => item.shortCode === shortCode && item.status !== 'draft')
  return voting ? votingSchema.parse(voting) : null
}

export async function fetchExpectedJurors(votingId: string): Promise<
  { id: string; fullName: string; nameKey: string; profile: EvaluatorProfileId }[]
> {
  void votingId
  return []
}

export async function addExpectedJuror(
  votingId: string,
  fullName: string,
  profile: EvaluatorProfileId,
): Promise<void> {
  void votingId
  void fullName
  void profile
}

export async function removeExpectedJuror(votingId: string, jurorId: string): Promise<void> {
  void votingId
  void jurorId
}

export async function mergeJuryParticipants(keepId: string, dropId: string): Promise<void> {
  void keepId
  void dropId
}

export async function resetJuryParticipant(participantId: string): Promise<void> {
  void participantId
}

export async function deleteJuryParticipant(participantId: string): Promise<void> {
  void participantId
}

export async function unlockJuryEvaluation(participantId: string, groupId: string): Promise<void> {
  void participantId
  void groupId
}
