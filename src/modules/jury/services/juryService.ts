import { shouldUseMocks } from '../../../lib/supabase'
import * as mock from './juryService.mock'
import * as supabase from './juryService.supabase'

export {
  createEmptyScores,
  SUBMIT_EVALUATION_DELAY_MS,
  type SubmitEvaluationPayload,
  type UpsertJuryParticipantPayload,
} from './juryHelpers'

function impl() {
  return shouldUseMocks() ? mock : supabase
}

export function upsertJuryParticipant(
  ...args: Parameters<typeof mock.upsertJuryParticipant>
): ReturnType<typeof mock.upsertJuryParticipant> {
  return impl().upsertJuryParticipant(...args)
}

export function submitEvaluation(
  ...args: Parameters<typeof mock.submitEvaluation>
): ReturnType<typeof mock.submitEvaluation> {
  return impl().submitEvaluation(...args)
}
