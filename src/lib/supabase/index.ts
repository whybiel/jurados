export { getSupabaseClient, hasSupabaseConfig, shouldUseMocks } from './client'
export {
  createSlug,
  emptyVotingResults,
  mapCriterionRow,
  mapGroupRow,
  mapScoringRuleFromVoting,
  mapVotingRow,
} from './mappers'
export type {
  AdminEmailRow,
  CriterionRow,
  Database,
  EvaluationRow,
  EvaluationScoreItemRow,
  EvaluationScoreRow,
  GroupRow,
  JuryParticipantRow,
  ProfileRow,
  VotingRow,
} from './types'
