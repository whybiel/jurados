import type { z } from 'zod'
import type {
  criterionSchema,
  groupRankingSchema,
  groupSchema,
  inputKindSchema,
  juryProgressSchema,
  scoringRuleSchema,
  votingResultsSchema,
  votingSchema,
  votingStatusSchema,
} from '../schemas/votingSchemas'

export type VotingStatus = z.infer<typeof votingStatusSchema>
export type Voting = z.infer<typeof votingSchema>
export type Group = z.infer<typeof groupSchema>
export type InputKind = z.infer<typeof inputKindSchema>
export type Criterion = z.infer<typeof criterionSchema>
export type ScoringRule = z.infer<typeof scoringRuleSchema>
export type GroupRanking = z.infer<typeof groupRankingSchema>
export type JuryProgress = z.infer<typeof juryProgressSchema>
export type VotingResults = z.infer<typeof votingResultsSchema>

export const VOTING_STATUS_LABEL: Record<VotingStatus, string> = {
  in_progress: 'Em andamento',
  closed: 'Encerrada',
  draft: 'Rascunho',
}
