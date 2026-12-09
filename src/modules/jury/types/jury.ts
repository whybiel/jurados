import type { z } from 'zod'
import type { identificationSchema } from '../schemas/identificationSchema'

export type JuryParticipant = z.infer<typeof identificationSchema>

/** Nota por critério. `null` indica que o jurado ainda não pontuou. */
export type ScoresByCriterion = Record<string, number | null>

export const MIN_SCORE = 1
export const MAX_SCORE = 10
