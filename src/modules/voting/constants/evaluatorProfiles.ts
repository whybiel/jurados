export const EVALUATOR_PROFILES = [
  { id: 'banca', label: 'Banca (Aché e Dadoteca)', path: 'banca' },
  { id: 'mentores', label: 'Mentores (Dadoteca)', path: 'mentores' },
  { id: 'gestores', label: 'Bancada de Líderes (Aché)', path: 'duvidas' },
] as const

export const FINAL_SCORE_CAPTION =
  'A pontuação final reúne a Banca (Aché e Dadoteca), os Mentores (Dadoteca) e a Bancada de Líderes (Aché).'

export type EvaluatorProfileId = (typeof EVALUATOR_PROFILES)[number]['id']

export function evaluatorProfileLabel(profileId: string): string {
  return EVALUATOR_PROFILES.find((profile) => profile.id === profileId)?.label ?? profileId
}

export function isEvaluatorProfileId(value: string): value is EvaluatorProfileId {
  return EVALUATOR_PROFILES.some((profile) => profile.id === value)
}
