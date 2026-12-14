export type ScoreProfile = 'banca' | 'mentores'
export type ScoreInputKind = 'score' | 'rubric' | 'attendance' | 'questions'

export interface OfficialScoreCriterion {
  id: string
  weight: number
  profile: ScoreProfile
  inputKind: ScoreInputKind
}

export interface OfficialScoreParticipant {
  id: string
  profile: ScoreProfile
  concluded: boolean
}

export interface OfficialScoreEvaluation {
  id: string
  groupId: string
  participantId: string
}

export interface OfficialScoreValue {
  evaluationId: string
  criterionId: string
  score: number | null
  abstained: boolean
}

export interface OfficialScoreGroup {
  id: string
  name: string
  isActive: boolean
}

export interface OfficialScoreInput {
  groups: OfficialScoreGroup[]
  criteria: OfficialScoreCriterion[]
  participants: OfficialScoreParticipant[]
  evaluations: OfficialScoreEvaluation[]
  scores: OfficialScoreValue[]
  bancaMinRaters: number
  copilotMinRaters: number
  votingOpen: boolean
}

export interface OfficialGroupScore {
  groupId: string
  name: string
  averageScore: number
  isProvisional: boolean
}

export interface OfficialScoreResult {
  ranking: OfficialGroupScore[]
  isProvisional: boolean
  baseBancaCount: number
  baseMentorCount: number
}

type CriterionRule = 'banca' | 'rubric' | 'attendance' | 'open'

function ruleFor(criterion: OfficialScoreCriterion): CriterionRule | null {
  if (criterion.inputKind === 'questions') return null
  if (criterion.profile === 'banca') return 'banca'
  if (criterion.inputKind === 'rubric') return 'rubric'
  if (criterion.inputKind === 'attendance') return 'attendance'
  return 'open'
}

function average(values: number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length
}

export function calculateOfficialScore(input: OfficialScoreInput): OfficialScoreResult {
  const activeGroupIds = input.groups.filter((group) => group.isActive).map((group) => group.id)
  const groupsByParticipant = new Map<string, Set<string>>()

  for (const evaluation of input.evaluations) {
    const covered = groupsByParticipant.get(evaluation.participantId) ?? new Set<string>()
    covered.add(evaluation.groupId)
    groupsByParticipant.set(evaluation.participantId, covered)
  }

  const fullCoverageIds = new Set(
    input.participants
      .filter((participant) => activeGroupIds.every((groupId) => groupsByParticipant.get(participant.id)?.has(groupId)))
      .map((participant) => participant.id),
  )

  const profileById = new Map(input.participants.map((participant) => [participant.id, participant.profile]))
  const evaluationById = new Map(input.evaluations.map((evaluation) => [evaluation.id, evaluation]))

  const scoresFor = (groupId: string, criterionId: string, accepts: (participantId: string) => boolean) => {
    const values: number[] = []
    for (const score of input.scores) {
      if (score.criterionId !== criterionId || score.abstained || score.score == null) continue
      const evaluation = evaluationById.get(score.evaluationId)
      if (!evaluation || evaluation.groupId !== groupId || !accepts(evaluation.participantId)) continue
      values.push(score.score)
    }
    return values
  }

  const assess = (groupId: string, criterion: OfficialScoreCriterion, rule: CriterionRule) => {
    if (rule === 'banca' || rule === 'rubric') {
      const profile = rule === 'banca' ? 'banca' : 'mentores'
      const minimum = rule === 'banca' ? input.bancaMinRaters : input.copilotMinRaters
      const values = scoresFor(
        groupId,
        criterion.id,
        (participantId) => fullCoverageIds.has(participantId) && profileById.get(participantId) === profile,
      )
      return {
        state: values.length >= minimum ? 'evaluated' : 'pending',
        mean: values.length === 0 ? 0 : average(values),
      } as const
    }

    const values = scoresFor(groupId, criterion.id, () => true)
    if (values.length === 0) return { state: 'pending', mean: 0 } as const
    return { state: 'evaluated', mean: average(values) } as const
  }

  const ranking = input.groups.map((group) => {
    let weighted = 0
    let denominator = 0
    let pending = false

    for (const criterion of input.criteria) {
      const rule = ruleFor(criterion)
      if (!rule) continue
      const outcome = assess(group.id, criterion, rule)
      if (outcome.state === 'pending') pending = true
      denominator += criterion.weight
      weighted += outcome.mean * criterion.weight
    }

    return {
      groupId: group.id,
      name: group.name,
      averageScore: denominator <= 0 ? 0 : Number((weighted / denominator).toFixed(2)),
      isProvisional: input.votingOpen || pending,
    }
  })

  ranking.sort((left, right) => right.averageScore - left.averageScore || left.name.localeCompare(right.name, 'pt-BR'))

  return {
    ranking,
    isProvisional: input.votingOpen || ranking.some((item) => item.isProvisional),
    baseBancaCount: input.participants.filter(
      (participant) => participant.profile === 'banca' && fullCoverageIds.has(participant.id),
    ).length,
    baseMentorCount: input.participants.filter(
      (participant) => participant.profile === 'mentores' && fullCoverageIds.has(participant.id),
    ).length,
  }
}
