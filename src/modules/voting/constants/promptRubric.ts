/** Nesta etapa ficam as duas perguntas que mais definem o uso do Copilot: o objetivo do prompt e a iteração. */
export const PROMPT_RUBRIC = [
  { key: 'objetivo', label: 'O prompt tinha um objetivo claro?' },
  { key: 'iteracao', label: 'Houve iteração e refinamento com o Copilot?' },
] as const

export type PromptRubricKey = (typeof PROMPT_RUBRIC)[number]['key']

export const SUGGESTED_BANCA_MIN_RATERS = 3
export const SUGGESTED_COPILOT_MIN_RATERS = 2

export const SCORE_BAND_CAPTION = '1–3 não atende · 4–6 atende parcialmente · 7–8 atende bem · 9–10 excelente'

export const AGREEMENT_SCALE_CAPTION = '1 = discordo totalmente · 10 = concordo totalmente'
