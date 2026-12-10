export const PROMPT_RUBRIC = [
  { key: 'objetivo', label: 'Objetivo claro' },
  { key: 'contexto', label: 'Contexto fornecido' },
  { key: 'fonte', label: 'Fonte ou material de apoio indicado' },
  { key: 'resultado', label: 'Resultado esperado definido' },
  { key: 'iteracao', label: 'Iteração e refinamento' },
  { key: 'evidencia', label: 'Evidência no vídeo' },
] as const

export type PromptRubricKey = (typeof PROMPT_RUBRIC)[number]['key']

export const DEFAULT_DOUBT_QUESTIONS = [
  { position: 1, prompt: 'O grupo entendeu o problema de negócio da sua área?', weight: 30 },
  { position: 2, prompt: 'O grupo incorporou suas orientações na solução?', weight: 30 },
  { position: 3, prompt: 'A solução é viável no dia a dia da operação?', weight: 25 },
  { position: 4, prompt: 'A equipe teve postura profissional e engajada na conversa?', weight: 15 },
] as const

export const SUGGESTED_BANCA_MIN_RATERS = 3
export const SUGGESTED_COPILOT_MIN_RATERS = 2

export const SCORE_BAND_CAPTION = '1–3 não atende · 4–6 atende parcialmente · 7–8 atende bem · 9–10 excelente'

export const AGREEMENT_SCALE_CAPTION = '1 = discordo totalmente · 10 = concordo totalmente'
