import { createContext, useContext } from 'react'
import type { CriterionFormData } from '../../admin/schemas/criterionFormSchema'
import type { GroupFormData } from '../../admin/schemas/groupFormSchema'
import type { Criterion, Group, ScoringRule } from '../types/voting'

export interface VotingSessionContextValue {
  votingId: string
  groups: Group[]
  criteria: Criterion[]
  scoringRule: ScoringRule
  accessMode: string
  votingName: string
  setVotingName: (name: string) => void
  addGroup: (data: GroupFormData) => Promise<void>
  updateGroup: (groupId: string, data: GroupFormData) => Promise<void>
  setCriteria: (criteria: Criterion[]) => void
  addCriterion: (data?: Partial<CriterionFormData>) => Promise<void>
  updateCriterion: (criterionId: string, data: Partial<CriterionFormData>) => void
  removeCriterion: (criterionId: string) => Promise<void>
  updateScoringRule: (patch: Partial<ScoringRule>) => Promise<void>
  setAccessMode: (accessMode: string) => Promise<void>
}

export const VotingSessionContext = createContext<VotingSessionContextValue | null>(null)

export function useVotingSession(): VotingSessionContextValue {
  const context = useContext(VotingSessionContext)
  if (!context) {
    throw new Error('useVotingSession deve ser usado dentro de VotingSessionProvider')
  }
  return context
}
