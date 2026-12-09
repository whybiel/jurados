export const EVALUATOR_PROFILES = [
  { id: 'banca', label: 'Banca' },
  { id: 'mentores', label: 'Mentores (Dadoteca)' },
  { id: 'gestores', label: 'Gestores' },
] as const

export type EvaluatorProfileId = (typeof EVALUATOR_PROFILES)[number]['id']

export function evaluatorProfileLabel(profileId: string): string {
  return EVALUATOR_PROFILES.find((profile) => profile.id === profileId)?.label ?? profileId
}

export function isEvaluatorProfileId(value: string): value is EvaluatorProfileId {
  return EVALUATOR_PROFILES.some((profile) => profile.id === value)
}
