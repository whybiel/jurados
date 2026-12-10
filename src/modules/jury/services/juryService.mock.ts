import { assertEventIsOpen } from '../../voting/utils/eventWindow'
import { readVotingWindow } from '../../voting/services/votingService.mock'
import type { EvaluatorProfileId } from '../../voting/constants/evaluatorProfiles'
import type { DraftByCriterion } from '../types/jury'
import {
  SUBMIT_EVALUATION_DELAY_MS,
  type SubmitEvaluationPayload,
  type SubmitGestorReviewPayload,
  type UpsertJuryParticipantPayload,
} from './juryHelpers'
import type { JuryDirectoryPerson } from './juryService.supabase'

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

export async function fetchJuryDirectory(votingId: string): Promise<{
  expected: JuryDirectoryPerson[]
  entered: JuryDirectoryPerson[]
}> {
  void votingId
  return { expected: [], entered: [] }
}

export async function upsertJuryParticipant(
  payload: UpsertJuryParticipantPayload,
): Promise<{ id: string; fullName: string; profile: EvaluatorProfileId }> {
  const schedule = readVotingWindow(payload.votingId)
  if (schedule) assertEventIsOpen(schedule.startsAt, schedule.endsAt)

  await wait(200)
  return {
    id: `mock-jury-${payload.fullName.toLocaleLowerCase('pt-BR').replace(/\s+/g, '-')}`,
    fullName: payload.fullName.trim(),
    profile: payload.profile,
  }
}

export async function fetchJuryLocks(
  votingId: string,
  participantId: string,
): Promise<{ lockedGroupIds: string[]; unlockedGroupIds: string[] }> {
  void votingId
  void participantId
  return { lockedGroupIds: [], unlockedGroupIds: [] }
}

export async function fetchGroupDraft(
  votingId: string,
  participantId: string,
  groupId: string,
  criteria: unknown,
): Promise<DraftByCriterion | null> {
  void votingId
  void participantId
  void groupId
  void criteria
  return null
}

export async function submitEvaluation(payload: SubmitEvaluationPayload): Promise<void> {
  void payload
  await wait(SUBMIT_EVALUATION_DELAY_MS)
}

export async function submitGestorReview(payload: SubmitGestorReviewPayload): Promise<void> {
  void payload
  await wait(SUBMIT_EVALUATION_DELAY_MS)
}

export async function fetchGestorAnswers(
  votingId: string,
  participantId: string,
  criterion: unknown,
): Promise<{ groupId: string; locked: boolean; draft: DraftByCriterion[string] }[]> {
  void votingId
  void participantId
  void criterion
  return []
}
