import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useCriteria, useGroups } from '../../voting/hooks/useVotingData'
import {
  createEmptyDrafts,
  fetchGroupDraft,
  fetchJuryLocks,
  isScoreInRange,
  submitEvaluation,
  toCriterionSubmission,
  upsertJuryParticipant,
} from '../services/juryService'
import { MAX_SCORE, MIN_SCORE, type DraftByCriterion, type JuryParticipant } from '../types/jury'
import { JuryContext, type JuryContextValue } from './JuryContext'

export function JuryProvider({ votingId, children }: { votingId: string; children: ReactNode }) {
  const allCriteria = useCriteria()
  const groups = useGroups()
  const [participant, setParticipant] = useState<JuryParticipant>({ name: '', profile: 'banca', projectName: '' })
  const criteria = useMemo(
    () => allCriteria.filter((criterion) => criterion.evaluatorProfile === participant.profile),
    [allCriteria, participant.profile],
  )
  const criteriaKey = criteria.map((criterion) => criterion.id).join('|')
  const [selectedGroupId, setSelectedGroupId] = useState(() => groups[0]?.id ?? '')
  const [submittedGroupIds, setSubmittedGroupIds] = useState<string[]>([])
  const [unlockedGroupIds, setUnlockedGroupIds] = useState<string[]>([])
  const [drafts, setDrafts] = useState<DraftByCriterion>({})

  useEffect(() => {
    setDrafts(createEmptyDrafts(criteria))
  }, [criteriaKey, criteria])

  const selectGroup = useCallback(
    async (groupId: string) => {
      setSelectedGroupId(groupId)
      if (!participant.id || !unlockedGroupIds.includes(groupId)) {
        setDrafts(createEmptyDrafts(criteria))
        return
      }
      const saved = await fetchGroupDraft(votingId, participant.id, groupId, criteria)
      setDrafts(saved ?? createEmptyDrafts(criteria))
    },
    [criteria, participant.id, unlockedGroupIds, votingId],
  )

  const selectScore = useCallback((criterionId: string, score: number) => {
    if (!isScoreInRange(score) || score < MIN_SCORE || score > MAX_SCORE) return
    setDrafts((current) => ({
      ...current,
      [criterionId]: {
        ...(current[criterionId] ?? { score: null, abstained: false, promptText: '', justification: '', items: {} }),
        score,
        abstained: false,
      },
    }))
  }, [])

  const setAbstained = useCallback((criterionId: string, abstained: boolean) => {
    setDrafts((current) => ({
      ...current,
      [criterionId]: {
        ...(current[criterionId] ?? { score: null, abstained: false, promptText: '', justification: '', items: {} }),
        abstained,
        score: abstained ? null : current[criterionId]?.score ?? null,
      },
    }))
  }, [])

  const setPromptText = useCallback((criterionId: string, promptText: string) => {
    setDrafts((current) => ({
      ...current,
      [criterionId]: {
        ...(current[criterionId] ?? { score: null, abstained: false, promptText: '', justification: '', items: {} }),
        promptText,
      },
    }))
  }, [])

  const setJustification = useCallback((criterionId: string, justification: string) => {
    setDrafts((current) => ({
      ...current,
      [criterionId]: {
        ...(current[criterionId] ?? { score: null, abstained: false, promptText: '', justification: '', items: {} }),
        justification,
      },
    }))
  }, [])

  const setItemScore = useCallback((criterionId: string, itemKey: string, score: number) => {
    if (!isScoreInRange(score)) return
    setDrafts((current) => {
      const currentDraft = current[criterionId] ?? {
        score: null,
        abstained: false,
        promptText: '',
        justification: '',
        items: {},
      }
      return {
        ...current,
        [criterionId]: {
          ...currentDraft,
          items: { ...currentDraft.items, [itemKey]: score },
        },
      }
    })
  }, [])

  const identifyParticipant = useCallback(
    async (nextParticipant: JuryParticipant) => {
      const saved = await upsertJuryParticipant({
        votingId,
        fullName: nextParticipant.name,
        profile: nextParticipant.profile,
        projectName: nextParticipant.projectName,
      })
      const identified = {
        ...nextParticipant,
        id: saved.id,
        name: saved.fullName,
        profile: saved.profile,
      }
      setParticipant(identified)
      const locks = await fetchJuryLocks(votingId, saved.id)
      setSubmittedGroupIds(locks.lockedGroupIds)
      setUnlockedGroupIds(locks.unlockedGroupIds)
    },
    [votingId],
  )

  const submitCurrentEvaluation = useCallback(async () => {
    const submissions = criteria.map((criterion) =>
      toCriterionSubmission(criterion, drafts[criterion.id] ?? {
        score: null,
        abstained: false,
        promptText: '',
        justification: '',
        items: {},
      }),
    )
    await submitEvaluation({
      votingId,
      participant,
      groupId: selectedGroupId,
      submissions,
    })
    setSubmittedGroupIds((currentIds) =>
      currentIds.includes(selectedGroupId) ? currentIds : [...currentIds, selectedGroupId],
    )
    setUnlockedGroupIds((currentIds) => currentIds.filter((groupId) => groupId !== selectedGroupId))
  }, [criteria, drafts, participant, selectedGroupId, votingId])

  const value = useMemo<JuryContextValue>(
    () => ({
      votingId,
      participant,
      selectedGroupId,
      submittedGroupIds,
      unlockedGroupIds,
      drafts,
      updateParticipant: identifyParticipant,
      selectGroup,
      selectScore,
      setAbstained,
      setPromptText,
      setJustification,
      setItemScore,
      submitCurrentEvaluation,
    }),
    [
      votingId,
      participant,
      selectedGroupId,
      submittedGroupIds,
      unlockedGroupIds,
      drafts,
      identifyParticipant,
      selectGroup,
      selectScore,
      setAbstained,
      setPromptText,
      setJustification,
      setItemScore,
      submitCurrentEvaluation,
    ],
  )

  return <JuryContext.Provider value={value}>{children}</JuryContext.Provider>
}
