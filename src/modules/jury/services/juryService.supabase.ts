import { getSupabaseClient } from '../../../lib/supabase'
import type { VotingRow } from '../../../lib/supabase'
import { assertEventIsOpen } from '../../voting/utils/eventWindow'
import { type SubmitEvaluationPayload, type UpsertJuryParticipantPayload } from './juryHelpers'

async function resolveVotingUuid(votingIdOrSlug: string): Promise<string> {
  const supabase = getSupabaseClient()
  const bySlug = await supabase.from('votings').select('id').eq('slug', votingIdOrSlug).maybeSingle()
  if (bySlug.data) return (bySlug.data as Pick<VotingRow, 'id'>).id

  const byId = await supabase.from('votings').select('id').eq('id', votingIdOrSlug).maybeSingle()
  if (byId.data) return (byId.data as Pick<VotingRow, 'id'>).id

  throw new Error(`Votação não encontrada: ${votingIdOrSlug}`)
}

async function assertVotingIsOpen(votingIdOrSlug: string): Promise<void> {
  const supabase = getSupabaseClient()
  const bySlug = await supabase
    .from('votings')
    .select('starts_at, ends_at')
    .eq('slug', votingIdOrSlug)
    .maybeSingle()

  const row =
    bySlug.data ??
    (
      await supabase.from('votings').select('starts_at, ends_at').eq('id', votingIdOrSlug).maybeSingle()
    ).data

  if (!row) throw new Error(`Votação não encontrada: ${votingIdOrSlug}`)

  const schedule = row as Pick<VotingRow, 'starts_at' | 'ends_at'>
  assertEventIsOpen(schedule.starts_at ?? '', schedule.ends_at ?? '')
}

export async function upsertJuryParticipant(
  payload: UpsertJuryParticipantPayload,
): Promise<{ id: string; fullName: string }> {
  await assertVotingIsOpen(payload.votingId)
  const supabase = getSupabaseClient()
  const votingId = await resolveVotingUuid(payload.votingId)
  const fullName = payload.fullName.trim()

  const existing = await supabase
    .from('jury_participants')
    .select('id, full_name')
    .eq('voting_id', votingId)
    .ilike('full_name', fullName)
    .maybeSingle()

  if (existing.data) {
    const { error } = await supabase
      .from('jury_participants')
      .update({ evaluator_profile: payload.profile })
      .eq('id', existing.data.id)
    if (error) throw error
    return {
      id: existing.data.id,
      fullName: existing.data.full_name,
    }
  }

  const { data, error } = await supabase
    .from('jury_participants')
    .insert({ voting_id: votingId, full_name: fullName, evaluator_profile: payload.profile })
    .select('id, full_name')
    .single()

  if (error) throw error
  return { id: data.id, fullName: data.full_name }
}

export async function submitEvaluation(payload: SubmitEvaluationPayload): Promise<void> {
  const supabase = getSupabaseClient()
  const votingId = await resolveVotingUuid(payload.votingId)
  const participant = await upsertJuryParticipant({
    votingId: payload.votingId,
    fullName: payload.participant.name,
    profile: payload.participant.profile,
  })

  const scoreEntries = Object.entries(payload.scores).filter(
    (entry): entry is [string, number] => typeof entry[1] === 'number',
  )

  if (scoreEntries.length === 0) {
    throw new Error('Informe ao menos uma nota antes de enviar.')
  }

  const existingEval = await supabase
    .from('evaluations')
    .select('id')
    .eq('voting_id', votingId)
    .eq('group_id', payload.groupId)
    .eq('jury_participant_id', participant.id)
    .maybeSingle()

  let evaluationId = existingEval.data?.id

  if (evaluationId) {
    const { error } = await supabase
      .from('evaluations')
      .update({ submitted_at: new Date().toISOString() })
      .eq('id', evaluationId)
    if (error) throw error
  } else {
    const { data, error } = await supabase
      .from('evaluations')
      .insert({
        voting_id: votingId,
        group_id: payload.groupId,
        jury_participant_id: participant.id,
      })
      .select('id')
      .single()
    if (error) throw error
    evaluationId = data.id
  }

  await supabase.from('evaluation_scores').delete().eq('evaluation_id', evaluationId)

  const { error: scoresError } = await supabase.from('evaluation_scores').insert(
    scoreEntries.map(([criterionId, score]) => ({
      evaluation_id: evaluationId!,
      criterion_id: criterionId,
      score,
    })),
  )

  if (scoresError) throw scoresError
}
