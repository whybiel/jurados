import { invalidateCachedPromises, cachedPromise } from '../../../global/utils/cachedPromise'
import { createSlug, emptyVotingResults, getSupabaseClient, mapCriterionRow, mapGroupRow, mapScoringRuleFromVoting, mapVotingRow } from '../../../lib/supabase'
import type { CriterionFormData } from '../../admin/schemas/criterionFormSchema'
import type { GroupFormData } from '../../admin/schemas/groupFormSchema'
import type { Criterion, Group, ScoringRule, Voting, VotingResults } from '../types/voting'
import { votingStatusForWindow } from '../utils/eventWindow'
import type { VotingRow } from '../../../lib/supabase'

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
    let query = supabase.from('criteria').select('*').order('position', { ascending: true })

    if (votingId) {
      const voting = await resolveVotingRow(votingId)
      query = query.eq('voting_id', voting.id)
    }

    const { data, error } = await query
    if (error) throw error
    return ((data ?? []) as Parameters<typeof mapCriterionRow>[0][]).map(mapCriterionRow)
  })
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

    const [{ data: participants }, { data: evaluations }, { data: scores }] = await Promise.all([
      supabase.from('jury_participants').select('id, full_name').eq('voting_id', voting.id).order('full_name'),
      supabase.from('evaluations').select('id, group_id, jury_participant_id').eq('voting_id', voting.id),
      supabase.from('evaluation_scores').select('evaluation_id, criterion_id, score'),
    ])

    const evaluationList = evaluations ?? []
    const scoreList = scores ?? []
    const participantList = participants ?? []
    const criteria = await fetchCriteria(voting.slug)

    const weightByCriterion = Object.fromEntries(criteria.map((c) => [c.id, c.weight]))
    const scoresByEvaluation = new Map<string, { criterion_id: string; score: number }[]>()
    for (const score of scoreList) {
      const list = scoresByEvaluation.get(score.evaluation_id) ?? []
      list.push(score)
      scoresByEvaluation.set(score.evaluation_id, list)
    }

    const ranking = groups.map((group) => {
      const groupEvals = evaluationList.filter((item) => item.group_id === group.id)
      const averages = groupEvals.map((evaluation) => {
        const evalScores = scoresByEvaluation.get(evaluation.id) ?? []
        const totalWeight = evalScores.reduce((sum, item) => sum + (weightByCriterion[item.criterion_id] ?? 0), 0)
        if (totalWeight <= 0) return 0
        return evalScores.reduce((sum, item) => {
          const weight = weightByCriterion[item.criterion_id] ?? 0
          return sum + Number(item.score) * weight
        }, 0) / totalWeight
      })
      const averageScore =
        averages.length === 0 ? 0 : averages.reduce((sum, value) => sum + value, 0) / averages.length

      return {
        groupId: group.id,
        position: group.position,
        name: group.name,
        averageScore: Number(averageScore.toFixed(2)),
      }
    }).sort((a, b) => b.averageScore - a.averageScore)

    const evaluatedGroupsByJury = new Map<string, Set<string>>()
    for (const evaluation of evaluationList) {
      const set = evaluatedGroupsByJury.get(evaluation.jury_participant_id) ?? new Set()
      set.add(evaluation.group_id)
      evaluatedGroupsByJury.set(evaluation.jury_participant_id, set)
    }

    const activeGroupCount = groups.filter((group) => group.isActive).length
    const juryProgress = participantList.map((participant) => ({
      name: participant.full_name,
      isCompleted: (evaluatedGroupsByJury.get(participant.id)?.size ?? 0) >= activeGroupCount && activeGroupCount > 0,
    }))

    const finishedJuryCount = juryProgress.filter((item) => item.isCompleted).length

    return {
      finishedJuryCount,
      totalJuryCount: participantList.length,
      receivedEvaluationCount: evaluationList.length,
      groupCount: groups.length,
      ranking: ranking.map((item, index) => ({
        ...item,
        position: String(index + 1).padStart(2, '0'),
      })),
      juryProgress: juryProgress.slice(0, 4),
      hiddenJuryCount: Math.max(0, juryProgress.length - 4),
      closingNotice: voting.ends_at
        ? `A classificação pode mudar até o encerramento em ${new Date(voting.ends_at).toLocaleString('pt-BR')}.`
        : '',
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

  const { data: row, error } = await supabase
    .from('criteria')
    .insert({
      voting_id: voting.id,
      position: existing.length + 1,
      name: data?.name?.trim() || 'Novo critério',
      description: data?.description?.trim() || 'Descreva o que será avaliado.',
      weight: data?.weight ?? 0,
    })
    .select('*')
    .single()

  if (error) throw error
  invalidateCachedPromises('sb:')
  return mapCriterionRow(row as Parameters<typeof mapCriterionRow>[0])
}

export async function updateCriterion(
  votingId: string,
  criterionId: string,
  data: Partial<CriterionFormData>,
): Promise<Criterion> {
  void votingId
  const supabase = getSupabaseClient()
  const patch: Record<string, string | number> = {}
  if (data.name !== undefined) patch.name = data.name
  if (data.description !== undefined) patch.description = data.description
  if (data.weight !== undefined) patch.weight = data.weight

  const { data: row, error } = await supabase
    .from('criteria')
    .update(patch)
    .eq('id', criterionId)
    .select('*')
    .single()

  if (error) throw error
  invalidateCachedPromises('sb:')
  return mapCriterionRow(row as Parameters<typeof mapCriterionRow>[0])
}

export async function deleteCriterion(votingId: string, criterionId: string): Promise<void> {
  void votingId
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('criteria').delete().eq('id', criterionId)
  if (error) throw error
  invalidateCachedPromises('sb:')
}
