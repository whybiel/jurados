import { invalidateCachedPromises, cachedPromise } from '../../../global/utils/cachedPromise'
import { createSlug, emptyVotingResults, getSupabaseClient, mapCriterionRow, mapGroupRow, mapScoringRuleFromVoting, mapVotingRow } from '../../../lib/supabase'
import type { VotingRow } from '../../../lib/supabase'
import type { CriterionFormData } from '../../admin/schemas/criterionFormSchema'
import type { GroupFormData } from '../../admin/schemas/groupFormSchema'
import { orderCriteria } from '../constants/eventCriteria'
import { DEFAULT_DOUBT_QUESTIONS, SUGGESTED_BANCA_MIN_RATERS, SUGGESTED_COPILOT_MIN_RATERS } from '../constants/promptRubric'
import type { Criterion, Group, ScoringRule, Voting, VotingResults } from '../types/voting'
import { buildJuryParticipation } from '../utils/buildJuryParticipation'
import { calculateOfficialScore } from '../utils/calculateOfficialScore'
import { votingStatusForWindow } from '../utils/eventWindow'
import { inferInputKind } from '../utils/inputKind'
import { isReservedShortCode, normalizePersonName } from '../utils/personName'

async function requireUserId(): Promise<string> {
  const supabase = getSupabaseClient()
  const { data, error } = await supabase.auth.getUser()
  if (error || !data.user) {
    throw new Error('É necessário estar autenticado.')
  }
  return data.user.id
}

async function resolveVotingRow(votingIdOrSlug: string): Promise<VotingRow> {
  const supabase = getSupabaseClient()
  const bySlug = await supabase.from('votings').select('*').eq('slug', votingIdOrSlug).maybeSingle()
  if (bySlug.data) return bySlug.data as VotingRow

  const byId = await supabase.from('votings').select('*').eq('id', votingIdOrSlug).maybeSingle()
  if (byId.data) return byId.data as VotingRow

  throw new Error(`Votação não encontrada: ${votingIdOrSlug}`)
}

async function countRelated(votingUuid: string) {
  const supabase = getSupabaseClient()
  const [groups, criteria, jury] = await Promise.all([
    supabase.from('groups').select('id', { count: 'exact', head: true }).eq('voting_id', votingUuid),
    supabase.from('criteria').select('id', { count: 'exact', head: true }).eq('voting_id', votingUuid),
    supabase.from('jury_participants').select('id', { count: 'exact', head: true }).eq('voting_id', votingUuid),
  ])

  return {
    groupCount: groups.count ?? 0,
    criterionCount: criteria.count ?? 0,
    juryCount: jury.count ?? 0,
    completedJuryCount: 0,
  }
}

export function fetchVotings(): Promise<Voting[]> {
  return cachedPromise('sb:votings', async () => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from('votings').select('*').order('created_at', { ascending: false })
    if (error) throw error

    const rows = (data ?? []) as VotingRow[]
    return Promise.all(
      rows.map(async (row) => mapVotingRow(row, await countRelated(row.id))),
    )
  })
}

export function fetchVotingById(votingId: string): Promise<Voting> {
  return cachedPromise(`sb:voting:${votingId}`, async () => {
    const row = await resolveVotingRow(votingId)
    return mapVotingRow(row, await countRelated(row.id))
  })
}

export function fetchVotingBySlug(slug: string): Promise<Voting> {
  return fetchVotingById(slug)
}

export function fetchGroups(votingId?: string): Promise<Group[]> {
  const key = votingId ? `sb:groups:${votingId}` : 'sb:groups'
  return cachedPromise(key, async () => {
    const supabase = getSupabaseClient()
    let query = supabase.from('groups').select('*').order('position', { ascending: true })

    if (votingId) {
      const voting = await resolveVotingRow(votingId)
      query = query.eq('voting_id', voting.id)
    }

    const { data, error } = await query
    if (error) throw error
    return ((data ?? []) as Parameters<typeof mapGroupRow>[0][]).map(mapGroupRow)
  })
}

export function fetchCriteria(votingId?: string): Promise<Criterion[]> {
  const key = votingId ? `sb:criteria:${votingId}` : 'sb:criteria'
  return cachedPromise(key, async () => {
    const supabase = getSupabaseClient()
    const voting = votingId ? await resolveVotingRow(votingId) : null
    const embedded = supabase.from('criteria').select('*, criterion_questions(*)').order('position', { ascending: true })
    const embeddedResult = await (voting ? embedded.eq('voting_id', voting.id) : embedded)

    if (!embeddedResult.error) {
      return orderCriteria(((embeddedResult.data ?? []) as Parameters<typeof mapCriterionRow>[0][]).map(mapCriterionRow))
    }

    const plain = supabase.from('criteria').select('*').order('position', { ascending: true })
    const plainResult = await (voting ? plain.eq('voting_id', voting.id) : plain)
    if (plainResult.error) throw embeddedResult.error
    return orderCriteria(((plainResult.data ?? []) as Parameters<typeof mapCriterionRow>[0][]).map(mapCriterionRow))
  })
}

async function ensureDoubtQuestions(criterionId: string, inputKind: Criterion['inputKind']): Promise<void> {
  if (inputKind !== 'questions') return
  const supabase = getSupabaseClient()
  const existing = await supabase
    .from('criterion_questions')
    .select('id', { count: 'exact', head: true })
    .eq('criterion_id', criterionId)
  if (existing.error) throw existing.error
  if ((existing.count ?? 0) > 0) return

  const { error } = await supabase.from('criterion_questions').insert(
    DEFAULT_DOUBT_QUESTIONS.map((question) => ({
      criterion_id: criterionId,
      position: question.position,
      prompt: question.prompt,
      weight: question.weight,
    })),
  )
  if (error) throw error
}

export function fetchScoringRule(votingId?: string): Promise<ScoringRule> {
  const key = votingId ? `sb:scoring-rule:${votingId}` : 'sb:scoring-rule'
  return cachedPromise(key, async () => {
    if (!votingId) {
      return { scale: '0 a 10', interval: '1 ponto', calculation: 'Média ponderada' }
    }
    const row = await resolveVotingRow(votingId)
    return mapScoringRuleFromVoting(row)
  })
}

export async function loadVotingResults(votingId?: string): Promise<VotingResults> {
  if (!votingId) return emptyVotingResults()

    const supabase = getSupabaseClient()
    const voting = await resolveVotingRow(votingId)
    const groups = await fetchGroups(voting.slug)

    const [{ data: participants }, { data: evaluations }, { data: scores }, { data: expected }] = await Promise.all([
      supabase
        .from('jury_participants')
        .select('id, full_name, name_key, evaluator_profile, project_name, concluded_at, expected_juror_id')
        .eq('voting_id', voting.id)
        .order('full_name'),
      supabase.from('evaluations').select('id, group_id, jury_participant_id').eq('voting_id', voting.id),
      supabase.from('evaluation_scores').select('evaluation_id, criterion_id, score, abstained'),
      supabase.from('expected_jurors').select('id, full_name, name_key, evaluator_profile').eq('voting_id', voting.id),
    ])

    const evaluationList = evaluations ?? []
    const scoreList = scores ?? []
    const participantList = participants ?? []
    const expectedList = expected ?? []
    const criteria = await fetchCriteria(voting.slug)
    const activeGroups = groups.filter((group) => group.isActive)
    const votingOpen = voting.status !== 'closed'

    const official = calculateOfficialScore({
      groups: groups.map((group) => ({ id: group.id, name: group.name, isActive: group.isActive })),
      criteria: criteria.map((criterion) => ({
        id: criterion.id,
        weight: criterion.weight,
        profile: criterion.evaluatorProfile,
        inputKind: criterion.inputKind,
      })),
      participants: participantList.map((participant) => ({
        id: participant.id,
        profile: participant.evaluator_profile,
        concluded: participant.concluded_at != null,
      })),
      evaluations: evaluationList.map((evaluation) => ({
        id: evaluation.id,
        groupId: evaluation.group_id,
        participantId: evaluation.jury_participant_id,
      })),
      scores: scoreList.map((score) => ({
        evaluationId: score.evaluation_id,
        criterionId: score.criterion_id,
        score: score.score == null ? null : Number(score.score),
        abstained: Boolean(score.abstained),
      })),
      bancaMinRaters: voting.banca_min_raters ?? SUGGESTED_BANCA_MIN_RATERS,
      copilotMinRaters: voting.copilot_min_raters ?? SUGGESTED_COPILOT_MIN_RATERS,
      votingOpen,
    })

    const juryProgress = buildJuryParticipation({
      activeGroupIds: activeGroups.map((group) => group.id),
      expected: expectedList.map((person) => ({
        id: person.id,
        fullName: person.full_name,
        profile: person.evaluator_profile,
        nameKey: person.name_key,
      })),
      participants: participantList.map((participant) => ({
        id: participant.id,
        fullName: participant.full_name,
        profile: participant.evaluator_profile,
        nameKey: participant.name_key,
        projectName: participant.project_name ?? '',
        concluded: participant.concluded_at != null,
        expectedJurorId: participant.expected_juror_id,
      })),
      evaluations: evaluationList.map((evaluation) => ({
        groupId: evaluation.group_id,
        participantId: evaluation.jury_participant_id,
      })),
    })

    const finishedJuryCount = juryProgress.filter((item) => item.isCompleted).length
    const base = `Baseado em ${official.baseBancaCount} jurados da banca, ${official.baseMentorCount} mentores e ${official.baseManagerCount} gestores.`
    const until = voting.ends_at
      ? ` A ordem pode mudar até ${new Date(voting.ends_at).toLocaleString('pt-BR')}.`
      : ' A ordem pode mudar até o fim da janela.'

    return {
      finishedJuryCount,
      totalJuryCount: juryProgress.length,
      receivedEvaluationCount: evaluationList.length,
      groupCount: groups.length,
      ranking: official.ranking.map((item, index) => ({
        ...item,
        position: String(index + 1).padStart(2, '0'),
      })),
      juryProgress,
      hiddenJuryCount: 0,
      closingNotice: official.isProvisional ? `Resultado provisório. ${base}${until}` : base,
      isProvisional: official.isProvisional,
      baseBancaCount: official.baseBancaCount,
      baseMentorCount: official.baseMentorCount,
      baseManagerCount: official.baseManagerCount,
      bancaMinRaters: voting.banca_min_raters ?? SUGGESTED_BANCA_MIN_RATERS,
      copilotMinRaters: voting.copilot_min_raters ?? SUGGESTED_COPILOT_MIN_RATERS,
      minimumsRelaxed:
        (voting.banca_min_raters ?? SUGGESTED_BANCA_MIN_RATERS) < SUGGESTED_BANCA_MIN_RATERS ||
        (voting.copilot_min_raters ?? SUGGESTED_COPILOT_MIN_RATERS) < SUGGESTED_COPILOT_MIN_RATERS,
    }
}

export function fetchVotingResults(votingId?: string): Promise<VotingResults> {
  const key = votingId ? `sb:voting-results:${votingId}` : 'sb:voting-results'
  return cachedPromise(key, () => loadVotingResults(votingId))
}

export async function resetVotingResults(votingId: string): Promise<void> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const { error } = await supabase.rpc('reset_voting_results', { target_voting_id: voting.id })

  if (error) {
    if (error.code === 'PGRST202') {
      throw new Error('O reset ainda não foi habilitado no banco. Rode a migration 006 no SQL Editor.')
    }
    throw new Error(error.message)
  }

  invalidateCachedPromises('sb:voting')
}

export async function createVoting(name: string): Promise<Voting> {
  const supabase = getSupabaseClient()
  const ownerId = await requireUserId()
  const baseSlug = createSlug(name) || `votacao-${Date.now()}`
  const slug = `${baseSlug}-${Date.now().toString(36)}`

  const { data, error } = await supabase
    .from('votings')
    .insert({
      owner_id: ownerId,
      name,
      slug,
      code: '01',
      tagline: '',
      description: '',
      status: votingStatusForWindow('', ''),
      entry_label: 'grupos',
      access_mode: 'Jurados com o link de acesso',
      score_scale: '0 a 10',
      score_interval: '1 ponto',
      score_calculation: 'Média ponderada',
    })
    .select('*')
    .single()

  if (error) throw error
  invalidateCachedPromises('sb:')
  return mapVotingRow(data as VotingRow)
}

export async function updateVotingSchedule(
  votingId: string,
  schedule: { name: string; description: string; startsAt: string | null; endsAt: string | null },
): Promise<void> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const { error } = await supabase
    .from('votings')
    .update({
      name: schedule.name,
      description: schedule.description,
      starts_at: schedule.startsAt,
      ends_at: schedule.endsAt,
      status: votingStatusForWindow(schedule.startsAt ?? '', schedule.endsAt ?? ''),
    })
    .eq('id', voting.id)

  if (error) throw error
  invalidateCachedPromises('sb:')
}

export async function updateVotingAccessMode(votingId: string, accessMode: string): Promise<void> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const { error } = await supabase.from('votings').update({ access_mode: accessMode }).eq('id', voting.id)
  if (error) throw error
  invalidateCachedPromises('sb:')
}

export async function updateScoringRule(votingId: string, rule: ScoringRule): Promise<ScoringRule> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const { error } = await supabase
    .from('votings')
    .update({
      score_scale: rule.scale,
      score_interval: rule.interval,
      score_calculation: rule.calculation,
    })
    .eq('id', voting.id)
  if (error) throw error
  invalidateCachedPromises('sb:')
  return rule
}

export async function createGroup(votingId: string, data: GroupFormData): Promise<Group> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const existing = await fetchGroups(voting.slug)

  const { data: row, error } = await supabase
    .from('groups')
    .insert({
      voting_id: voting.id,
      position: existing.length + 1,
      name: data.name,
      modality: '',
      tagline: '',
      color: data.color,
      is_active: true,
    })
    .select('*')
    .single()

  if (error) throw error
  invalidateCachedPromises('sb:')
  return mapGroupRow(row as Parameters<typeof mapGroupRow>[0])
}

export async function updateGroup(votingId: string, groupId: string, data: GroupFormData): Promise<Group> {
  void votingId
  const supabase = getSupabaseClient()
  const { data: row, error } = await supabase
    .from('groups')
    .update({
      name: data.name,
      color: data.color,
    })
    .eq('id', groupId)
    .select('*')
    .single()

  if (error) throw error
  invalidateCachedPromises('sb:')
  return mapGroupRow(row as Parameters<typeof mapGroupRow>[0])
}

export async function createCriterion(votingId: string, data?: Partial<CriterionFormData>): Promise<Criterion> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const existing = await fetchCriteria(voting.slug)

  const name = data?.name?.trim() || 'Novo ponto avaliado'
  const inputKind = inferInputKind(name)
  const { data: row, error } = await supabase
    .from('criteria')
    .insert({
      voting_id: voting.id,
      position: existing.length + 1,
      name,
      description: data?.description?.trim() || 'Descreva o que será avaliado.',
      weight: data?.weight ?? 0,
      evaluator_profile: data?.evaluatorProfile ?? 'banca',
      input_kind: inputKind,
    })
    .select('*, criterion_questions(*)')
    .single()

  if (error) throw error
  await ensureDoubtQuestions(row.id, inputKind)
  const refreshed = await supabase.from('criteria').select('*, criterion_questions(*)').eq('id', row.id).single()
  if (refreshed.error) throw refreshed.error
  invalidateCachedPromises('sb:')
  return mapCriterionRow(refreshed.data as Parameters<typeof mapCriterionRow>[0])
}

export async function updateCriterion(
  votingId: string,
  criterionId: string,
  data: Partial<CriterionFormData>,
): Promise<Criterion> {
  void votingId
  const supabase = getSupabaseClient()
  const patch: Record<string, string | number> = {}
  if (data.name !== undefined) {
    patch.name = data.name
    patch.input_kind = inferInputKind(data.name)
  }
  if (data.description !== undefined) patch.description = data.description
  if (data.weight !== undefined) patch.weight = data.weight
  if (data.evaluatorProfile !== undefined) patch.evaluator_profile = data.evaluatorProfile

  const { error } = await supabase.from('criteria').update(patch).eq('id', criterionId)

  if (error) throw error
  if (typeof patch.input_kind === 'string') {
    await ensureDoubtQuestions(criterionId, inferInputKind(String(patch.name ?? '')))
  }
  const refreshed = await supabase.from('criteria').select('*, criterion_questions(*)').eq('id', criterionId).single()
  if (refreshed.error) throw refreshed.error
  invalidateCachedPromises('sb:')
  return mapCriterionRow(refreshed.data as Parameters<typeof mapCriterionRow>[0])
}

export async function deleteCriterion(votingId: string, criterionId: string): Promise<void> {
  void votingId
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('criteria').delete().eq('id', criterionId)
  if (error) throw error
  invalidateCachedPromises('sb:')
}

export async function updateVotingEventRules(
  votingId: string,
  rules: { shortCode: string; bancaMinRaters: number; copilotMinRaters: number },
): Promise<void> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const shortCode = rules.shortCode.trim().toLowerCase()
  if (shortCode && isReservedShortCode(shortCode)) {
    throw new Error('Esse código curto já é usado por um endereço do sistema.')
  }

  const { error } = await supabase
    .from('votings')
    .update({
      short_code: shortCode || null,
      banca_min_raters: rules.bancaMinRaters,
      copilot_min_raters: rules.copilotMinRaters,
    })
    .eq('id', voting.id)

  if (error) throw new Error(error.message)
  invalidateCachedPromises('sb:')
}

export async function fetchVotingByShortCode(shortCode: string): Promise<Voting | null> {
  const code = shortCode.trim().toLowerCase()
  if (!code) return null
  return cachedPromise(`sb:voting-short:${code}`, async () => {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from('votings').select('*').eq('short_code', code).maybeSingle()
    if (error) throw error
    if (!data) return null
    const row = data as VotingRow
    return mapVotingRow(row, await countRelated(row.id))
  })
}

export async function fetchExpectedJurors(votingId: string) {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const { data, error } = await supabase
    .from('expected_jurors')
    .select('id, full_name, name_key, evaluator_profile')
    .eq('voting_id', voting.id)
    .order('full_name')
  if (error) throw error
  return (data ?? []).map((person) => ({
    id: person.id,
    fullName: person.full_name,
    nameKey: person.name_key,
    profile: person.evaluator_profile as Criterion['evaluatorProfile'],
  }))
}

export async function addExpectedJuror(
  votingId: string,
  fullName: string,
  profile: Criterion['evaluatorProfile'],
): Promise<void> {
  const supabase = getSupabaseClient()
  const voting = await resolveVotingRow(votingId)
  const name = fullName.trim()
  const { error } = await supabase.from('expected_jurors').insert({
    voting_id: voting.id,
    full_name: name,
    name_key: normalizePersonName(name),
    evaluator_profile: profile,
  })
  if (error) {
    if (error.code === '23505') throw new Error('Esse nome já está na lista.')
    throw new Error(error.message)
  }
  invalidateCachedPromises('sb:')
}

export async function removeExpectedJuror(votingId: string, jurorId: string): Promise<void> {
  void votingId
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('expected_jurors').delete().eq('id', jurorId)
  if (error) throw new Error(error.message)
  invalidateCachedPromises('sb:')
}

async function runParticipantRpc(name: string, args: Record<string, string>): Promise<void> {
  const supabase = getSupabaseClient()
  const { error } = await supabase.rpc(name, args)
  if (error) {
    if (error.code === 'PGRST202') {
      throw new Error('Essa ação ainda não foi habilitada no banco. Rode a migration 008 no SQL Editor.')
    }
    throw new Error(error.message)
  }
  invalidateCachedPromises('sb:')
}

export function mergeJuryParticipants(keepId: string, dropId: string): Promise<void> {
  return runParticipantRpc('merge_jury_participants', { keep_id: keepId, drop_id: dropId })
}

export function resetJuryParticipant(participantId: string): Promise<void> {
  return runParticipantRpc('reset_jury_participant', { target_participant_id: participantId })
}

export function deleteJuryParticipant(participantId: string): Promise<void> {
  return runParticipantRpc('delete_jury_participant', { target_participant_id: participantId })
}

export function unlockJuryEvaluation(participantId: string, groupId: string): Promise<void> {
  return runParticipantRpc('unlock_jury_evaluation', {
    target_participant_id: participantId,
    target_group_id: groupId,
  })
}
