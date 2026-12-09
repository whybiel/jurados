import {
  SUBMIT_EVALUATION_DELAY_MS,
  type SubmitEvaluationPayload,
  type UpsertJuryParticipantPayload,
} from './juryHelpers'
import { readVotingWindow } from '../../voting/services/votingService.mock'
import { assertEventIsOpen } from '../../voting/utils/eventWindow'

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms)
  })
}

export async function upsertJuryParticipant(
  payload: UpsertJuryParticipantPayload,
): Promise<{ id: string; fullName: string }> {
  const schedule = readVotingWindow(payload.votingId)
  if (schedule) assertEventIsOpen(schedule.startsAt, schedule.endsAt)

  await wait(200)
  return {
    id: `mock-jury-${payload.fullName.toLocaleLowerCase('pt-BR').replace(/\s+/g, '-')}`,
    fullName: payload.fullName.trim(),
  }
}

export async function submitEvaluation(payload: SubmitEvaluationPayload): Promise<void> {
  void payload
  await wait(SUBMIT_EVALUATION_DELAY_MS)
}
