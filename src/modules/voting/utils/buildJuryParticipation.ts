import type { ScoreProfile } from './calculateOfficialScore'

export interface ParticipationSource {
  id: string
  fullName: string
  profile: ScoreProfile
  nameKey: string
  projectName: string
  concluded: boolean
  expectedJurorId: string | null
}

export interface ExpectedParticipationSource {
  id: string
  fullName: string
  profile: ScoreProfile
  nameKey: string
}

export interface JuryParticipationItem {
  participantId: string
  name: string
  profile: ScoreProfile
  evaluatedGroupCount: number
  activeGroupCount: number
  isCompleted: boolean
  hasEntered: boolean
  projectName: string
}

const PROFILE_ORDER: Record<ScoreProfile, number> = {
  banca: 0,
  mentores: 1,
}

function isScoreProfile(profile: string): profile is ScoreProfile {
  return profile === 'banca' || profile === 'mentores'
}

export function buildJuryParticipation(input: {
  activeGroupIds: string[]
  expected: ExpectedParticipationSource[]
  participants: ParticipationSource[]
  evaluations: { groupId: string; participantId: string }[]
}): JuryParticipationItem[] {
  const activeGroupIds = new Set(input.activeGroupIds)
  const activeGroupCount = input.activeGroupIds.length
  const coveredByParticipant = new Map<string, Set<string>>()

  for (const evaluation of input.evaluations) {
    if (!activeGroupIds.has(evaluation.groupId)) continue
    const covered = coveredByParticipant.get(evaluation.participantId) ?? new Set<string>()
    covered.add(evaluation.groupId)
    coveredByParticipant.set(evaluation.participantId, covered)
  }

  const matchedParticipantIds = new Set<string>()
  const evaluatedCount = (participantId: string) => coveredByParticipant.get(participantId)?.size ?? 0

  const fromRoster = input.expected
    .filter((person) => isScoreProfile(person.profile))
    .map((person) => {
      const participant = input.participants.find(
        (item) => item.expectedJurorId === person.id || item.nameKey === person.nameKey,
      )
      if (participant) matchedParticipantIds.add(participant.id)
      const count = participant ? evaluatedCount(participant.id) : 0
      return {
        participantId: participant?.id ?? '',
        name: person.fullName,
        profile: person.profile,
        evaluatedGroupCount: count,
        activeGroupCount,
        isCompleted: Boolean(participant) && activeGroupCount > 0 && count >= activeGroupCount,
        hasEntered: Boolean(participant),
        projectName: participant?.projectName ?? '',
      }
    })

  const fromEntry = input.participants
    .filter((participant) => !matchedParticipantIds.has(participant.id) && isScoreProfile(participant.profile))
    .map((participant) => {
      const count = evaluatedCount(participant.id)
      return {
        participantId: participant.id,
        name: participant.fullName,
        profile: participant.profile,
        evaluatedGroupCount: count,
        activeGroupCount,
        isCompleted: activeGroupCount > 0 && count >= activeGroupCount,
        hasEntered: true,
        projectName: participant.projectName,
      }
    })

  return [...fromRoster, ...fromEntry].sort(
    (left, right) =>
      PROFILE_ORDER[left.profile] - PROFILE_ORDER[right.profile] || left.name.localeCompare(right.name, 'pt-BR'),
  )
}
