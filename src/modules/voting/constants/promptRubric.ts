export const PROMPT_RUBRIC = [
  { key: 'objetivo', label: 'Objetivo claro' },
  { key: 'contexto', label: 'Contexto fornecido' },
  { key: 'fonte', label: 'Fonte ou material de apoio indicado' },
  { key: 'resultado', label: 'Resultado esperado definido' },
  { key: 'iteracao', label: 'Iteração e refinamento' },
] as const

export type PromptRubricKey = (typeof PROMPT_RUBRIC)[number]['key']

export const DEFAULT_DOUBT_QUESTIONS = [
  { position: 1, prompt: 'O grupo entendeu o problema de negócio da sua área?', weight: 40 },
  { position: 2, prompt: 'O grupo incorporou suas orientações na solução?', weight: 40 },
  { position: 3, prompt: 'A equipe teve postura profissional e engajada na conversa?', weight: 20 },
] as const

const RETIRED_DOUBT_PROMPT = 'a solucao e viavel no dia a dia da operacao'

/** Perguntas retiradas da bancada de líderes. Continuam no banco até a migração, mas não entram na avaliação. */
export function isRetiredDoubtPrompt(prompt: string): boolean {
  const key = prompt
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9 ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  return key === RETIRED_DOUBT_PROMPT
}

export const SUGGESTED_BANCA_MIN_RATERS = 3
export const SUGGESTED_COPILOT_MIN_RATERS = 2

export const SCORE_BAND_CAPTION = '1–3 não atende · 4–6 atende parcialmente · 7–8 atende bem · 9–10 excelente'

export const AGREEMENT_SCALE_CAPTION = '1 = discordo totalmente · 10 = concordo totalmente'
