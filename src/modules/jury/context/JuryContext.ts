import { createContext, useContext } from 'react'
import type { DraftByCriterion, JuryParticipant } from '../types/jury'

export interface JuryContextValue {
  votingId: string
  participant: JuryParticipant
  selectedGroupId: string
  submittedGroupIds: string[]
  unlockedGroupIds: string[]
  drafts: DraftByCriterion
  updateParticipant: (participant: JuryParticipant) => Promise<void>
  selectGroup: (groupId: string) => Promise<void>
  selectScore: (criterionId: string, score: number) => void
  setAbstained: (criterionId: string, abstained: boolean) => void
  setPromptText: (criterionId: string, promptText: string) => void
  setJustification: (criterionId: string, justification: string) => void
  setItemScore: (criterionId: string, itemKey: string, score: number) => void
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
