export const EVALUATOR_PROFILES = [
  { id: 'banca', label: 'Banca', path: 'banca' },
  { id: 'mentores', label: 'Mentores', path: 'mentores' },
  { id: 'gestores', label: 'Banca de Dúvidas', path: 'duvidas' },
] as const

export type EvaluatorProfileId = (typeof EVALUATOR_PROFILES)[number]['id']

export function evaluatorProfileLabel(profileId: string): string {
  return EVALUATOR_PROFILES.find((profile) => profile.id === profileId)?.label ?? profileId
}

export function isEvaluatorProfileId(value: string): value is EvaluatorProfileId {
  return EVALUATOR_PROFILES.some((profile) => profile.id === value)
}
