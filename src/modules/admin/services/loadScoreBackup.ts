import { shouldUseMocks, getSupabaseClient } from '../../../lib/supabase'
import type { VotingRow } from '../../../lib/supabase'
import { DEFAULT_DOUBT_QUESTIONS, PROMPT_RUBRIC } from '../../voting/constants/promptRubric'
import {
  fetchCriteria,
  fetchExpectedJurors,
  fetchGroups,
  fetchVotingById,
  fetchVotingResults,
} from '../../voting/services/votingService'
import type { Criterion } from '../../voting/types/voting'
import { normalizePersonName } from '../../voting/utils/personName'
import type {
  BackupAggregate,
  BackupCriterion,
  BackupMark,
  BackupPerson,
  BackupQuestion,
  BackupWorkbookInput,
} from './backupWorkbook'

const FALLBACK_BANCA: BackupCriterion[] = [
  { id: 'desafio', name: 'Cumprimento do Desafio', weight: 35 },
  { id: 'narrativa', name: 'Abrangência e Criatividade da Narrativa', weight: 25 },
]

export async function loadScoreBackup(votingId: string, filled: boolean): Promise<BackupWorkbookInput> {
  const [voting, groups, criteria, expected] = await Promise.all([
    fetchVotingById(votingId),
    fetchGroups(votingId),
    fetchCriteria(votingId),
    fetchExpectedJurors(votingId),
  ])

  const activeGroups = groups
    .filter((group) => group.isActive)
    .sort((left, right) => left.position.localeCompare(right.position, 'pt-BR'))

  const bancaCriteria = criteria
    .filter((criterion) => criterion.evaluatorProfile === 'banca')
    .map(toCriterion)
  const copilot = criteria.find((criterion) => criterion.inputKind === 'rubric')
  const team = criteria.find((criterion) => criterion.inputKind === 'attendance')
  const leader = criteria.find((criterion) => criterion.evaluatorProfile === 'gestores' || criterion.inputKind === 'questions')
  const leaderQuestions = leaderQuestionsOf(leader)

  const input: BackupWorkbookInput = {
    votingName: voting.name,
    votingOpen: voting.status !== 'closed',
    filled,
    bancaMinRaters: voting.bancaMinRaters,
    copilotMinRaters: voting.copilotMinRaters,
    groups: activeGroups.map((group) => ({ id: group.id, name: group.name })),
    bancaCriteria: bancaCriteria.length > 0 ? bancaCriteria : FALLBACK_BANCA,
    copilotQuestions: PROMPT_RUBRIC.map((question) => ({ key: question.key, label: question.label })),
    copilotWeight: copilot?.weight ?? 15,
    teamCriterion: team ? toCriterion(team) : { id: 'equipe', name: 'Organização da Equipe', weight: 10 },
    leaderQuestions,
    leaderWeight: leader?.weight ?? 15,
    banca: [],
    mentors: [],
    leaders: [],
    bancaScores: [],
    copilotItems: [],
    copilotAggregates: [],
    teamScores: [],
    leaderItems: [],
    leaderAggregates: [],
  }

  if (!filled) return input
  if (shouldUseMocks()) return fillFromMock(input, votingId)

  const row = await resolveVotingRow(votingId)
  return fillFromDatabase(input, row.id, expected, copilot?.id ?? '', leader?.id ?? '')
}

function toCriterion(criterion: Criterion): BackupCriterion {
  return { id: criterion.id, name: criterion.name, weight: criterion.weight }
}

function leaderQuestionsOf(criterion: Criterion | undefined): BackupQuestion[] {
  if (criterion && criterion.questions.length > 0) {
    return criterion.questions.map((question) => ({
      key: question.id,
      label: question.prompt,
      weight: question.weight,
    }))
  }
  return DEFAULT_DOUBT_QUESTIONS.map((question) => ({
    key: `pergunta-${question.position}`,
    label: question.prompt,
    weight: question.weight,
  }))
}

async function fillFromMock(input: BackupWorkbookInput, votingId: string): Promise<BackupWorkbookInput> {
  const results = await fetchVotingResults(votingId)
  const banca = results.juryProgress.filter((person) => person.profile === 'banca')
  const mentors = results.juryProgress.filter((person) => person.profile === 'mentores')
  const leaders = results.juryProgress.filter((person) => person.profile === 'gestores')
  return {
    ...input,
    banca: banca.map((person) => ({ id: person.participantId, name: person.name })),
    mentors: mentors.map((person) => ({ id: person.participantId, name: person.name })),
    leaders: leaders.map((person) => ({ id: person.participantId, name: person.name })),
  }
}

async function resolveVotingRow(votingIdOrSlug: string): Promise<VotingRow> {
  const supabase = getSupabaseClient()
  const bySlug = await supabase.from('votings').select('*').eq('slug', votingIdOrSlug).maybeSingle()
  if (bySlug.data) return bySlug.data as VotingRow
  const byId = await supabase.from('votings').select('*').eq('id', votingIdOrSlug).maybeSingle()
  if (byId.data) return byId.data as VotingRow
  throw new Error(`Votação não encontrada: ${votingIdOrSlug}`)
}

async function fillFromDatabase(
  input: BackupWorkbookInput,
  votingUuid: string,
  expected: { id: string; fullName: string; nameKey: string; profile: 'banca' | 'mentores' | 'gestores' }[],
  copilotCriterionId: string,
  leaderCriterionId: string,
): Promise<BackupWorkbookInput> {
  const supabase = getSupabaseClient()
  const activeGroupIds = new Set(input.groups.map((group) => group.id))
  const [{ data: participants, error: participantError }, { data: evaluations, error: evaluationError }] = await Promise.all([
    supabase.from('jury_participants').select('id, full_name, name_key, evaluator_profile').eq('voting_id', votingUuid),
    supabase.from('evaluations').select('id, group_id, jury_participant_id').eq('voting_id', votingUuid),
  ])
  if (participantError) throw new Error(participantError.message)
  if (evaluationError) throw new Error(evaluationError.message)

  const evaluationList = evaluations ?? []
  const evaluationIds = evaluationList.map((evaluation) => evaluation.id)
  const scores = evaluationIds.length
    ? await supabase
        .from('evaluation_scores')
        .select('id, evaluation_id, criterion_id, score, abstained')
        .in('evaluation_id', evaluationIds)
    : { data: [], error: null }
  if (scores.error) throw new Error(scores.error.message)

  const scoreRows = scores.data ?? []
  const scoreIds = scoreRows.map((score) => score.id)
  const items = scoreIds.length
    ? await supabase.from('evaluation_score_items').select('evaluation_score_id, item_key, score').in('evaluation_score_id', scoreIds)
    : { data: [], error: null }
  if (items.error) throw new Error(items.error.message)

  const evaluationById = new Map(evaluationList.map((evaluation) => [evaluation.id, evaluation]))
  const itemsByScore = new Map<string, { item_key: string; score: number }[]>()
  for (const item of items.data ?? []) {
    const list = itemsByScore.get(item.evaluation_score_id) ?? []
    list.push(item)
    itemsByScore.set(item.evaluation_score_id, list)
  }

  const bancaIds = new Set(input.bancaCriteria.map((criterion) => criterion.id))
  const leaderKeys = new Set(input.leaderQuestions.map((question) => question.key))

  const bancaScores: BackupMark[] = []
  const copilotItems: BackupMark[] = []
  const copilotAggregates: BackupAggregate[] = []
  const teamScores: BackupMark[] = []
  const leaderItems: BackupMark[] = []
  const leaderAggregates: BackupAggregate[] = []

  for (const score of scoreRows) {
    if (score.abstained || score.score == null) continue
    const evaluation = evaluationById.get(score.evaluation_id)
    if (!evaluation || !activeGroupIds.has(evaluation.group_id)) continue
    const personId = evaluation.jury_participant_id
    const groupId = evaluation.group_id
    const numericScore = Number(score.score)
    const scoreItems = itemsByScore.get(score.id) ?? []

    if (bancaIds.has(score.criterion_id)) {
      bancaScores.push({ personId, groupId, key: score.criterion_id, score: numericScore })
    }
    if (score.criterion_id === input.teamCriterion.id) {
      teamScores.push({ personId, groupId, key: input.teamCriterion.id, score: numericScore })
    }
    if (copilotCriterionId && score.criterion_id === copilotCriterionId) {
      for (const item of scoreItems) {
        copilotItems.push({ personId, groupId, key: item.item_key, score: Number(item.score) })
      }
      copilotAggregates.push({
        personId,
        groupId,
        score: numericScore,
        itemKeys: scoreItems.map((item) => item.item_key),
      })
    }
    if (leaderCriterionId && score.criterion_id === leaderCriterionId) {
      for (const item of scoreItems) {
        if (!leaderKeys.has(item.item_key)) continue
        leaderItems.push({ personId, groupId, key: item.item_key, score: Number(item.score) })
      }
      leaderAggregates.push({
        personId,
        groupId,
        score: numericScore,
        itemKeys: scoreItems.map((item) => item.item_key),
      })
    }
  }

  const participantList = participants ?? []
  return {
    ...input,
    banca: mergePeople(participantList, expected, 'banca'),
    mentors: mergePeople(participantList, expected, 'mentores'),
    leaders: mergePeople(participantList, expected, 'gestores'),
    bancaScores,
    copilotItems,
    copilotAggregates,
    teamScores,
    leaderItems,
    leaderAggregates,
  }
}

function mergePeople(
  participants: { id: string; full_name: string; name_key: string; evaluator_profile: 'banca' | 'mentores' | 'gestores' }[],
  expected: { fullName: string; nameKey: string; profile: 'banca' | 'mentores' | 'gestores' }[],
  profile: 'banca' | 'mentores' | 'gestores',
): BackupPerson[] {
  const people: BackupPerson[] = []
  const seen = new Set<string>()
  for (const person of participants.filter((item) => item.evaluator_profile === profile)) {
    const key = person.name_key || normalizePersonName(person.full_name)
    if (seen.has(key)) continue
    seen.add(key)
    people.push({ id: person.id, name: person.full_name })
  }
  for (const person of expected.filter((item) => item.profile === profile)) {
    const key = person.nameKey || normalizePersonName(person.fullName)
    if (seen.has(key)) continue
    seen.add(key)
    people.push({ id: '', name: person.fullName })
  }
  return people.sort((left, right) => left.name.localeCompare(right.name, 'pt-BR'))
}
