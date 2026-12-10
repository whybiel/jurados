import type { z } from 'zod'
import type { identificationSchema } from '../schemas/identificationSchema'

export type JuryParticipant = z.infer<typeof identificationSchema> & {
  id?: string
}

/** Rascunho de um ponto avaliado. `score` nulo indica que ainda não foi definido. */
export interface CriterionDraft {
  score: number | null
  abstained: boolean
  promptText: string
  justification: string
  items: Record<string, number | null>
}

export type DraftByCriterion = Record<string, CriterionDraft>

export const MIN_SCORE = 1
export const MAX_SCORE = 10
