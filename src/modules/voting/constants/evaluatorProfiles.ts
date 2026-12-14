export const EVALUATOR_PROFILES = [
  { id: 'banca', label: 'Banca (Aché e Dadoteca)', path: 'banca' },
  { id: 'mentores', label: 'Mentores (Dadoteca)', path: 'mentores' },
] as const

export const FINAL_SCORE_CAPTION = 'A pontuação final reúne a Banca e os Mentores, com o peso de cada ponto.'

export type EvaluatorProfileId = (typeof EVALUATOR_PROFILES)[number]['id']

export function evaluatorProfileLabel(profileId: string): string {
  return EVALUATOR_PROFILES.find((profile) => profile.id === profileId)?.label ?? profileId
}

export function isEvaluatorProfileId(value: string): value is EvaluatorProfileId {
  return EVALUATOR_PROFILES.some((profile) => profile.id === value)
}
