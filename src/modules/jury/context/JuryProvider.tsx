import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { useCriteria, useGroups } from '../../voting/hooks/useVotingData'
import { createEmptyScores, submitEvaluation, upsertJuryParticipant } from '../services/juryService'
import { MAX_SCORE, MIN_SCORE, type JuryParticipant, type ScoresByCriterion } from '../types/jury'
import { JuryContext, type JuryContextValue } from './JuryContext'

export function JuryProvider({ votingId, children }: { votingId: string; children: ReactNode }) {
  const criteria = useCriteria()
  const groups = useGroups()
  const [participant, setParticipant] = useState<JuryParticipant>({ name: '' })
  const [selectedGroupId, setSelectedGroupId] = useState(() => groups[0]?.id ?? '')
  const [submittedGroupIds, setSubmittedGroupIds] = useState<string[]>([])
  const [scores, setScores] = useState<ScoresByCriterion>(() => createEmptyScores(criteria))

  const selectGroup = useCallback(
    (groupId: string) => {
      setSelectedGroupId(groupId)
      setScores(createEmptyScores(criteria))
    },
    [criteria],
  )

  const selectScore = useCallback((criterionId: string, score: number) => {
    if (score < MIN_SCORE || score > MAX_SCORE) return
    setScores((currentScores) => ({
      ...currentScores,
      [criterionId]: score,
    }))
  }, [])

  const identifyParticipant = useCallback(
    async (nextParticipant: JuryParticipant) => {
      setParticipant(nextParticipant)
      await upsertJuryParticipant({
        votingId,
        fullName: nextParticipant.name,
      })
    },
    [votingId],
  )

  const submitCurrentEvaluation = useCallback(async () => {
    await submitEvaluation({
      votingId,
      participant,
      groupId: selectedGroupId,
      scores,
    })
    setSubmittedGroupIds((currentIds) =>
      currentIds.includes(selectedGroupId) ? currentIds : [...currentIds, selectedGroupId],
    )
  }, [participant, scores, selectedGroupId, votingId])

  const value = useMemo<JuryContextValue>(
    () => ({
      votingId,
      participant,
      selectedGroupId,
      submittedGroupIds,
      scores,
      updateParticipant: identifyParticipant,
      selectGroup,
      selectScore,
      submitCurrentEvaluation,
    }),
    [
      votingId,
      participant,
      selectedGroupId,
      submittedGroupIds,
      scores,
      identifyParticipant,
      selectGroup,
      selectScore,
      submitCurrentEvaluation,
    ],
  )

  return <JuryContext.Provider value={value}>{children}</JuryContext.Provider>
}
