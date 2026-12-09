import { createContext, useContext } from 'react'
import type { JuryParticipant, ScoresByCriterion } from '../types/jury'

export interface JuryContextValue {
  votingId: string
  participant: JuryParticipant
  selectedGroupId: string
  submittedGroupIds: string[]
  scores: ScoresByCriterion
  updateParticipant: (participant: JuryParticipant) => Promise<void>
  selectGroup: (groupId: string) => void
  selectScore: (criterionId: string, score: number) => void
  submitCurrentEvaluation: () => Promise<void>
}

export const JuryContext = createContext<JuryContextValue | null>(null)

export function useJury(): JuryContextValue {
  const context = useContext(JuryContext)
  if (!context) {
    throw new Error('useJury deve ser usado dentro de JuryProvider')
  }
  return context
}
