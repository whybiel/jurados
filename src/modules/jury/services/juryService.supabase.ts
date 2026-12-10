import { getSupabaseClient } from '../../../lib/supabase'
import type { EvaluationScoreItemRow, EvaluationScoreRow, VotingRow } from '../../../lib/supabase'
import { evaluatorProfileLabel } from '../../voting/constants/evaluatorProfiles'
import type { EvaluatorProfileId } from '../../voting/constants/evaluatorProfiles'
import type { Criterion } from '../../voting/types/voting'
import { assertEventIsOpen } from '../../voting/utils/eventWindow'
import { normalizePersonName } from '../../voting/utils/personName'
import type { CriterionDraft, DraftByCriterion } from '../types/jury'
import {
  createEmptyDraft,
  createEmptyDrafts,
  toCriterionSubmission,
  type CriterionSubmission,
  type SubmitEvaluationPayload,
  type SubmitGestorReviewPayload,
  type UpsertJuryParticipantPayload,
} from './juryHelpers'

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

export interface JuryDirectoryPerson {
  id: string
  fullName: string
  profile: EvaluatorProfileId
  projectName: string
  nameKey: string
}

export async function fetchJuryDirectory(votingId: string): Promise<{
  expected: JuryDirectoryPerson[]
  entered: JuryDirectoryPerson[]
}> {
  const supabase = getSupabaseClient()
  const votingUuid = await resolveVotingUuid(votingId)
  const [{ data: expected, error: expectedError }, { data: entered, error: enteredError }] = await Promise.all([
    supabase
      .from('expected_jurors')
      .select('id, full_name, name_key, evaluator_profile')
      .eq('voting_id', votingUuid)
      .order('full_name'),
    supabase
      .from('jury_participants')
      .select('id, full_name, name_key, evaluator_profile, project_name')
      .eq('voting_id', votingUuid)
      .order('full_name'),
  ])
  if (expectedError) throw expectedError
  if (enteredError) throw enteredError

  return {
    expected: (expected ?? []).map((person) => ({
      id: person.id,
      fullName: person.full_name,
      profile: person.evaluator_profile as EvaluatorProfileId,
      projectName: '',
      nameKey: person.name_key,
    })),
    entered: (entered ?? []).map((person) => ({
      id: person.id,
      fullName: person.full_name,
      profile: person.evaluator_profile as EvaluatorProfileId,
      projectName: person.project_name ?? '',
      nameKey: person.name_key,
    })),
  }
}

export async function upsertJuryParticipant(
  payload: UpsertJuryParticipantPayload,
): Promise<{ id: string; fullName: string; profile: EvaluatorProfileId }> {
  await assertVotingIsOpen(payload.votingId)
  const supabase = getSupabaseClient()
  const votingId = await resolveVotingUuid(payload.votingId)
  const fullName = payload.fullName.trim()
  const nameKey = normalizePersonName(fullName)

  const expected = await supabase
    .from('expected_jurors')
    .select('id, full_name, evaluator_profile')
    .eq('voting_id', votingId)
    .eq('name_key', nameKey)
    .maybeSingle()
  if (expected.error) throw expected.error

  if (expected.data && expected.data.evaluator_profile !== payload.profile) {
    throw new Error(
      `Este nome está na lista de ${evaluatorProfileLabel(expected.data.evaluator_profile)}. Entre por esse papel.`,
    )
  }

  const canonicalName = expected.data?.full_name ?? fullName
  const profile = (expected.data?.evaluator_profile ?? payload.profile) as EvaluatorProfileId

  const existing = await supabase
    .from('jury_participants')
    .select('id, full_name, evaluator_profile, expected_juror_id')
    .eq('voting_id', votingId)
    .eq('name_key', nameKey)
    .maybeSingle()
  if (existing.error) throw existing.error

  if (existing.data) {
    if (existing.data.expected_juror_id && existing.data.evaluator_profile !== payload.profile) {
      throw new Error(
        `Este nome avalia como ${evaluatorProfileLabel(existing.data.evaluator_profile)}. O papel não muda.`,
      )
    }
    const { error } = await supabase
      .from('jury_participants')
      .update({
        project_name: payload.projectName?.trim() || null,
        ...(existing.data.expected_juror_id ? {} : { evaluator_profile: profile }),
      })
      .eq('id', existing.data.id)
    if (error) throw error
    return { id: existing.data.id, fullName: existing.data.full_name, profile: existing.data.evaluator_profile }
  }

  const { data, error } = await supabase
    .from('jury_participants')
    .insert({
      voting_id: votingId,
      full_name: canonicalName,
      name_key: nameKey,
      evaluator_profile: profile,
      project_name: payload.projectName?.trim() || null,
      expected_juror_id: expected.data?.id ?? null,
    })
    .select('id, full_name, evaluator_profile')
    .single()

  if (error) throw error
  return { id: data.id, fullName: data.full_name, profile: data.evaluator_profile as EvaluatorProfileId }
}

export async function fetchJuryLocks(
  votingId: string,
  participantId: string,
): Promise<{ lockedGroupIds: string[]; unlockedGroupIds: string[] }> {
  const supabase = getSupabaseClient()
  const resolvedVotingId = await resolveVotingUuid(votingId)
  const { data, error } = await supabase
    .from('evaluations')
    .select('group_id, is_locked')
    .eq('voting_id', resolvedVotingId)
    .eq('jury_participant_id', participantId)
  if (error) throw error

  const lockedGroupIds: string[] = []
  const unlockedGroupIds: string[] = []
  for (const evaluation of data ?? []) {
    if (evaluation.is_locked) lockedGroupIds.push(evaluation.group_id)
    else unlockedGroupIds.push(evaluation.group_id)
  }
  return { lockedGroupIds, unlockedGroupIds }
}

export async function fetchGroupDraft(
  votingId: string,
  participantId: string,
  groupId: string,
  criteria: Criterion[],
): Promise<DraftByCriterion | null> {
  const supabase = getSupabaseClient()
  const resolvedVotingId = await resolveVotingUuid(votingId)
  const evaluation = await supabase
    .from('evaluations')
    .select('id')
    .eq('voting_id', resolvedVotingId)
    .eq('jury_participant_id', participantId)
    .eq('group_id', groupId)
    .maybeSingle()
  if (evaluation.error) throw evaluation.error
  if (!evaluation.data) return null

  const scores = await supabase
    .from('evaluation_scores')
    .select('id, criterion_id, score, abstained, prompt_text, justification')
    .eq('evaluation_id', evaluation.data.id)
  if (scores.error) throw scores.error

  const scoreRows = (scores.data ?? []) as Pick<
    EvaluationScoreRow,
    'id' | 'criterion_id' | 'score' | 'abstained' | 'prompt_text' | 'justification'
  >[]
  const scoreIds = scoreRows.map((score) => score.id)
  const items = scoreIds.length
    ? await supabase
        .from('evaluation_score_items')
        .select('evaluation_score_id, item_key, score')
        .in('evaluation_score_id', scoreIds)
    : { data: [], error: null }
  if (items.error) throw items.error

  const itemRows = (items.data ?? []) as Pick<EvaluationScoreItemRow, 'evaluation_score_id' | 'item_key' | 'score'>[]
  const drafts = createEmptyDrafts(criteria)

  for (const score of scoreRows) {
    const draft = drafts[score.criterion_id] ?? createEmptyDraftFallback()
    draft.score = score.score == null ? null : Number(score.score)
    draft.abstained = Boolean(score.abstained)
    draft.promptText = score.prompt_text ?? ''
    draft.justification = score.justification ?? ''
    for (const item of itemRows.filter((entry) => entry.evaluation_score_id === score.id)) {
      draft.items[item.item_key] = Number(item.score)
    }
    drafts[score.criterion_id] = draft
  }

  return drafts
}

function createEmptyDraftFallback(): CriterionDraft {
  return { score: null, abstained: false, promptText: '', justification: '', items: {} }
}

async function writeEvaluation(
  votingId: string,
  participantId: string,
  groupId: string,
  submissions: CriterionSubmission[],
): Promise<void> {
  const supabase = getSupabaseClient()
  const existing = await supabase
    .from('evaluations')
    .select('id, is_locked')
    .eq('voting_id', votingId)
    .eq('group_id', groupId)
    .eq('jury_participant_id', participantId)
    .maybeSingle()
  if (existing.error) throw existing.error
  if (existing.data?.is_locked) {
    throw new Error('Esta avaliação já foi enviada. Peça ao admin para desbloquear se precisar corrigir.')
  }

  let evaluationId = existing.data?.id
  if (!evaluationId) {
    const created = await supabase
      .from('evaluations')
      .insert({
        voting_id: votingId,
        group_id: groupId,
        jury_participant_id: participantId,
        is_locked: false,
      })
      .select('id')
      .single()
    if (created.error) throw created.error
    evaluationId = created.data.id
  }

  const removed = await supabase.from('evaluation_scores').delete().eq('evaluation_id', evaluationId)
  if (removed.error) throw removed.error

  const usable = submissions.filter((submission) => submission.abstained || submission.score != null)
  if (usable.length === 0) throw new Error('Informe ao menos uma nota antes de enviar.')

  const inserted = await supabase
    .from('evaluation_scores')
    .insert(
      usable.map((submission) => ({
        evaluation_id: evaluationId,
        criterion_id: submission.criterionId,
        score: submission.abstained ? null : submission.score,
        abstained: submission.abstained,
        prompt_text: submission.promptText,
        justification: submission.justification,
        origin: 'manual',
      })),
    )
    .select('id, criterion_id')
  if (inserted.error) throw inserted.error

  const scoreIdByCriterion = new Map((inserted.data ?? []).map((row) => [row.criterion_id, row.id]))
  const items = usable.flatMap((submission) => {
    const scoreId = scoreIdByCriterion.get(submission.criterionId)
    if (!scoreId) return []
    return submission.items.map((item) => ({
      evaluation_score_id: scoreId,
      item_key: item.key,
      label: item.label,
      score: item.score,
      weight: item.weight,
    }))
  })

  if (items.length > 0) {
    const itemInsert = await supabase.from('evaluation_score_items').insert(items)
    if (itemInsert.error) throw itemInsert.error
  }

  const locked = await supabase
    .from('evaluations')
    .update({ is_locked: true, submitted_at: new Date().toISOString() })
    .eq('id', evaluationId)
  if (locked.error) throw locked.error
}

export async function submitEvaluation(payload: SubmitEvaluationPayload): Promise<void> {
  await assertVotingIsOpen(payload.votingId)
  const votingId = await resolveVotingUuid(payload.votingId)
  const participant = await upsertJuryParticipant({
    votingId: payload.votingId,
    fullName: payload.participant.name,
    profile: payload.participant.profile,
    projectName: payload.participant.projectName,
  })
  await writeEvaluation(votingId, participant.id, payload.groupId, payload.submissions)
}

export async function submitGestorReview(payload: SubmitGestorReviewPayload): Promise<void> {
  await assertVotingIsOpen(payload.votingId)
  const votingId = await resolveVotingUuid(payload.votingId)
  const participant = await upsertJuryParticipant({
    votingId: payload.votingId,
    fullName: payload.participant.name,
    profile: 'gestores',
    projectName: payload.participant.projectName,
  })

  const supabase = getSupabaseClient()
  const current = await supabase
    .from('evaluations')
    .select('id, group_id, is_locked')
    .eq('voting_id', votingId)
    .eq('jury_participant_id', participant.id)
  if (current.error) throw current.error

  const selectedIds = new Set(payload.groups.map((group) => group.groupId))
  for (const evaluation of current.data ?? []) {
    if (evaluation.is_locked || selectedIds.has(evaluation.group_id)) continue
    const removed = await supabase.from('evaluations').delete().eq('id', evaluation.id)
    if (removed.error) throw removed.error
  }

  for (const group of payload.groups) {
    const existing = (current.data ?? []).find((evaluation) => evaluation.group_id === group.groupId)
    if (existing?.is_locked) continue
    await writeEvaluation(votingId, participant.id, group.groupId, [
      toCriterionSubmission(payload.criterion, group.draft),
    ])
  }

  const concluded = await supabase
    .from('jury_participants')
    .update({ concluded_at: new Date().toISOString() })
    .eq('id', participant.id)
  if (concluded.error) throw concluded.error
}

export async function fetchGestorAnswers(
  votingId: string,
  participantId: string,
  criterion: Criterion,
): Promise<{ groupId: string; locked: boolean; draft: CriterionDraft }[]> {
  const supabase = getSupabaseClient()
  const resolvedVotingId = await resolveVotingUuid(votingId)
  const evaluations = await supabase
    .from('evaluations')
    .select('id, group_id, is_locked')
    .eq('voting_id', resolvedVotingId)
    .eq('jury_participant_id', participantId)
  if (evaluations.error) throw evaluations.error

  const rows = []
  for (const evaluation of evaluations.data ?? []) {
    const draft = await fetchGroupDraft(votingId, participantId, evaluation.group_id, [criterion])
    rows.push({
      groupId: evaluation.group_id,
      locked: Boolean(evaluation.is_locked),
      draft: draft?.[criterion.id] ?? createEmptyDraft(criterion),
    })
  }
  return rows
}
