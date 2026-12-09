import type { Voting } from '../../voting/types/voting'

export interface VotingStat {
  id: string
  value: string
  label: string
  hint: string
}

export interface VotingsOverview {
  stats: VotingStat[]
  featuredVoting: Voting | undefined
  otherVotings: Voting[]
  completionPercentage: number
}
