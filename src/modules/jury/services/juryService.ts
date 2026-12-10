import { shouldUseMocks } from '../../../lib/supabase'
import * as mock from './juryService.mock'
import * as supabase from './juryService.supabase'

export {
  createEmptyDraft,
  createEmptyDrafts,
  criterionDraftScore,
  isCriterionDraftComplete,
  isScoreInRange,
  SUBMIT_EVALUATION_DELAY_MS,
  toCriterionSubmission,
  type CriterionSubmission,
  type SubmitEvaluationPayload,
  type SubmitGestorReviewPayload,
  type UpsertJuryParticipantPayload,
} from './juryHelpers'

export type { JuryDirectoryPerson } from './juryService.supabase'

function impl() {
  return shouldUseMocks() ? mock : supabase
}

export function fetchJuryDirectory(
  ...args: Parameters<typeof supabase.fetchJuryDirectory>
): ReturnType<typeof supabase.fetchJuryDirectory> {
  return impl().fetchJuryDirectory(...args)
}

export function upsertJuryParticipant(
  ...args: Parameters<typeof supabase.upsertJuryParticipant>
): ReturnType<typeof supabase.upsertJuryParticipant> {
  return impl().upsertJuryParticipant(...args)
}

export function fetchJuryLocks(
  ...args: Parameters<typeof supabase.fetchJuryLocks>
): ReturnType<typeof supabase.fetchJuryLocks> {
  return impl().fetchJuryLocks(...args)
}

export function fetchGroupDraft(
  ...args: Parameters<typeof supabase.fetchGroupDraft>
): ReturnType<typeof supabase.fetchGroupDraft> {
  return impl().fetchGroupDraft(...args)
}

export function submitEvaluation(
  ...args: Parameters<typeof supabase.submitEvaluation>
): ReturnType<typeof supabase.submitEvaluation> {
  return impl().submitEvaluation(...args)
}

export function submitGestorReview(
  ...args: Parameters<typeof supabase.submitGestorReview>
): ReturnType<typeof supabase.submitGestorReview> {
  return impl().submitGestorReview(...args)
}

export function fetchGestorAnswers(
  ...args: Parameters<typeof supabase.fetchGestorAnswers>
): ReturnType<typeof supabase.fetchGestorAnswers> {
  return impl().fetchGestorAnswers(...args)
}
