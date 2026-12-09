import { use, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { CriterionFormData } from '../../admin/schemas/criterionFormSchema'
import type { GroupFormData } from '../../admin/schemas/groupFormSchema'
import {
  createCriterion,
  createGroup,
  deleteCriterion,
  fetchCriteria,
  fetchGroups,
  fetchScoringRule,
  fetchVotingById,
  updateCriterion as persistCriterion,
  updateGroup as persistGroup,
  updateScoringRule as persistScoringRule,
  updateVotingAccessMode,
} from '../services/votingService'
import type { Criterion, Group, ScoringRule } from '../types/voting'
import { VotingSessionContext, type VotingSessionContextValue } from './VotingSessionContext'

function VotingSessionProviderContent({
  votingId,
  initialGroups,
  initialCriteria,
  initialScoringRule,
  initialAccessMode,
  initialName,
  children,
}: {
  votingId: string
  initialGroups: Group[]
  initialCriteria: Criterion[]
  initialScoringRule: ScoringRule
  initialAccessMode: string
  initialName: string
  children: ReactNode
}) {
  const [groups, setGroups] = useState(initialGroups)
  const [criteria, setCriteria] = useState(initialCriteria)
  const [scoringRule, setScoringRule] = useState(initialScoringRule)
  const [accessMode, setAccessModeState] = useState(initialAccessMode)
  const [votingName, setVotingName] = useState(initialName)
  const criterionPersistTimers = useRef(new Map<string, number>())

  useEffect(() => {
    setGroups(initialGroups)
    setCriteria(initialCriteria)
    setScoringRule(initialScoringRule)
    setAccessModeState(initialAccessMode)
    setVotingName(initialName)
  }, [initialAccessMode, initialCriteria, initialGroups, initialName, initialScoringRule, votingId])

  useEffect(() => {
    const timers = criterionPersistTimers.current
    return () => {
      for (const timerId of timers.values()) {
        window.clearTimeout(timerId)
      }
      timers.clear()
    }
  }, [])

  const addGroup = useCallback(
    async (data: GroupFormData) => {
      const created = await createGroup(votingId, data)
      setGroups((currentGroups) => [...currentGroups, created])
    },
    [votingId],
  )

  const updateGroup = useCallback(
    async (groupId: string, data: GroupFormData) => {
      const updated = await persistGroup(votingId, groupId, data)
      setGroups((currentGroups) =>
        currentGroups.map((group) => (group.id === groupId ? updated : group)),
      )
    },
    [votingId],
  )

  const addCriterion = useCallback(
    async (data?: Partial<CriterionFormData>) => {
      const created = await createCriterion(votingId, data)
      setCriteria((currentCriteria) => [...currentCriteria, created])
    },
    [votingId],
  )

  const updateCriterion = useCallback(
    (criterionId: string, data: Partial<CriterionFormData>) => {
      setCriteria((currentCriteria) =>
        currentCriteria.map((criterion) =>
          criterion.id === criterionId
            ? {
                ...criterion,
                name: data.name ?? criterion.name,
                description: data.description ?? criterion.description,
                weight: data.weight ?? criterion.weight,
                evaluatorProfile: data.evaluatorProfile ?? criterion.evaluatorProfile,
              }
            : criterion,
        ),
      )

      const existingTimer = criterionPersistTimers.current.get(criterionId)
      if (existingTimer) window.clearTimeout(existingTimer)

      const timerId = window.setTimeout(() => {
        void persistCriterion(votingId, criterionId, data)
        criterionPersistTimers.current.delete(criterionId)
      }, 400)

      criterionPersistTimers.current.set(criterionId, timerId)
    },
    [votingId],
  )

  const removeCriterion = useCallback(
    async (criterionId: string) => {
      await deleteCriterion(votingId, criterionId)
      setCriteria((currentCriteria) => currentCriteria.filter((criterion) => criterion.id !== criterionId))
    },
    [votingId],
  )

  const updateScoringRule = useCallback(
    async (patch: Partial<ScoringRule>) => {
      setScoringRule((currentRule) => {
        const nextRule = { ...currentRule, ...patch }
        void persistScoringRule(votingId, nextRule)
        return nextRule
      })
    },
    [votingId],
  )

  const setAccessMode = useCallback(
    async (nextAccessMode: string) => {
      setAccessModeState(nextAccessMode)
      await updateVotingAccessMode(votingId, nextAccessMode)
    },
    [votingId],
  )

  const value = useMemo<VotingSessionContextValue>(
    () => ({
      votingId,
      groups,
      criteria,
      scoringRule,
      accessMode,
      votingName,
      setVotingName,
      addGroup,
      updateGroup,
      setCriteria,
      addCriterion,
      updateCriterion,
      removeCriterion,
      updateScoringRule,
      setAccessMode,
    }),
    [
      votingId,
      groups,
      criteria,
      scoringRule,
      accessMode,
      votingName,
      addGroup,
      updateGroup,
      addCriterion,
      updateCriterion,
      removeCriterion,
      updateScoringRule,
      setAccessMode,
    ],
  )

  return <VotingSessionContext.Provider value={value}>{children}</VotingSessionContext.Provider>
}

/** Carrega e persiste grupos/critérios/regras da votação ativa. */
export function VotingSessionProvider({
  votingId,
  children,
}: {
  votingId: string
  children: ReactNode
}) {
  const voting = use(fetchVotingById(votingId))
  const initialGroups = use(fetchGroups(votingId))
  const initialCriteria = use(fetchCriteria(votingId))
  const initialScoringRule = use(fetchScoringRule(votingId))

  return (
    <VotingSessionProviderContent
      votingId={votingId}
      initialGroups={initialGroups}
      initialCriteria={initialCriteria}
      initialScoringRule={initialScoringRule}
      initialAccessMode={voting.accessMode}
      initialName={voting.name}
    >
      {children}
    </VotingSessionProviderContent>
  )
}
