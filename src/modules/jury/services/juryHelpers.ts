import type { Criterion } from '../../voting/types/voting'
import type { JuryParticipant, ScoresByCriterion } from '../types/jury'

export const SUBMIT_EVALUATION_DELAY_MS = 1400

export function createEmptyScores(criteria: Criterion[]): ScoresByCriterion {
  return Object.fromEntries(criteria.map((criterion) => [criterion.id, null]))
}

export interface UpsertJuryParticipantPayload {
  votingId: string
  fullName: string
  profile: JuryParticipant['profile']
}

export interface SubmitEvaluationPayload {
  votingId: string
  participant: JuryParticipant
  groupId: string
  scores: ScoresByCriterion
}
