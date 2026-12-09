import { use } from 'react'
import { useVotingSession } from '../context/VotingSessionContext'
import { fetchVotingById, fetchVotingResults, fetchVotings } from '../services/votingService'

export function useVotings() {
  return use(fetchVotings())
}

export function useVoting(votingId: string) {
  return use(fetchVotingById(votingId))
}

export function useGroups() {
  return useVotingSession().groups
}

export function useCriteria() {
  return useVotingSession().criteria
}

/** Critérios exibidos ao jurado — os mesmos editados pelo admin. */
export function useJuryCriteria() {
  return useVotingSession().criteria
}

export function useScoringRule() {
  return useVotingSession().scoringRule
}

export function useVotingResults(votingId?: string) {
  return use(fetchVotingResults(votingId))
}
