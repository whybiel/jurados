import { shouldUseMocks } from '../../../lib/supabase'
import type { CriterionFormData } from '../../admin/schemas/criterionFormSchema'
import type { GroupFormData } from '../../admin/schemas/groupFormSchema'
import type { Criterion, Group, ScoringRule, Voting, VotingResults } from '../types/voting'
import * as mock from './votingService.mock'
import * as supabase from './votingService.supabase'

function impl() {
  return shouldUseMocks() ? mock : supabase
}

export function fetchVotings(): Promise<Voting[]> {
  return impl().fetchVotings()
}

export function fetchVotingById(votingId: string): Promise<Voting> {
  return impl().fetchVotingById(votingId)
}

export function fetchVotingBySlug(slug: string): Promise<Voting> {
  return impl().fetchVotingBySlug(slug)
}

export function fetchGroups(votingId?: string): Promise<Group[]> {
  return impl().fetchGroups(votingId)
}

export function fetchCriteria(votingId?: string): Promise<Criterion[]> {
  return impl().fetchCriteria(votingId)
}

export function fetchScoringRule(votingId?: string): Promise<ScoringRule> {
  return impl().fetchScoringRule(votingId)
}

export function fetchVotingResults(votingId?: string): Promise<VotingResults> {
  return impl().fetchVotingResults(votingId)
}

export function reloadVotingResults(votingId?: string): Promise<VotingResults> {
  return impl().loadVotingResults(votingId)
}

export function resetVotingResults(votingId: string): Promise<void> {
  return impl().resetVotingResults(votingId)
}

export function createVoting(name: string): Promise<Voting> {
  return impl().createVoting(name)
}

export function updateVotingAccessMode(votingId: string, accessMode: string): Promise<void> {
  return impl().updateVotingAccessMode(votingId, accessMode)
}

export function updateVotingSchedule(
  votingId: string,
  schedule: { name: string; description: string; startsAt: string | null; endsAt: string | null },
): Promise<void> {
  return impl().updateVotingSchedule(votingId, schedule)
}

export function updateScoringRule(votingId: string, rule: ScoringRule): Promise<ScoringRule> {
  return impl().updateScoringRule(votingId, rule)
}

export function createGroup(votingId: string, data: GroupFormData): Promise<Group> {
  return impl().createGroup(votingId, data)
}

export function updateGroup(votingId: string, groupId: string, data: GroupFormData): Promise<Group> {
  return impl().updateGroup(votingId, groupId, data)
}

export function createCriterion(votingId: string, data?: Partial<CriterionFormData>): Promise<Criterion> {
  return impl().createCriterion(votingId, data)
}

export function updateCriterion(
  votingId: string,
  criterionId: string,
  data: Partial<CriterionFormData>,
): Promise<Criterion> {
  return impl().updateCriterion(votingId, criterionId, data)
}

export function deleteCriterion(votingId: string, criterionId: string): Promise<void> {
  return impl().deleteCriterion(votingId, criterionId)
}

export function updateVotingEventRules(
  votingId: string,
  rules: { shortCode: string; bancaMinRaters: number; copilotMinRaters: number },
): Promise<void> {
  return impl().updateVotingEventRules(votingId, rules)
}

export function fetchVotingByShortCode(shortCode: string): Promise<Voting | null> {
  return impl().fetchVotingByShortCode(shortCode)
}

export function fetchExpectedJurors(
  votingId: string,
): ReturnType<typeof mock.fetchExpectedJurors> {
  return impl().fetchExpectedJurors(votingId)
}

export function addExpectedJuror(
  votingId: string,
  fullName: string,
  profile: Parameters<typeof mock.addExpectedJuror>[2],
): Promise<void> {
  return impl().addExpectedJuror(votingId, fullName, profile)
}

export function removeExpectedJuror(votingId: string, jurorId: string): Promise<void> {
  return impl().removeExpectedJuror(votingId, jurorId)
}

export function mergeJuryParticipants(keepId: string, dropId: string): Promise<void> {
  return impl().mergeJuryParticipants(keepId, dropId)
}

export function resetJuryParticipant(participantId: string): Promise<void> {
  return impl().resetJuryParticipant(participantId)
}

export function deleteJuryParticipant(participantId: string): Promise<void> {
  return impl().deleteJuryParticipant(participantId)
}

export function unlockJuryEvaluation(participantId: string, groupId: string): Promise<void> {
  return impl().unlockJuryEvaluation(participantId, groupId)
}
