import { z } from 'zod'
import { isReservedShortCode } from '../../voting/utils/personName'

export const votingEventRulesSchema = z.object({
  shortCode: z
    .string()
    .trim()
    .toLowerCase()
    .refine((value) => value === '' || /^[a-z]+$/.test(value), {
      message: 'Use só letras minúsculas, sem números, hífen ou acento.',
    })
    .refine((value) => value === '' || !isReservedShortCode(value), {
      message: 'Esse código curto já é usado por um endereço do sistema.',
    }),
  bancaMinRaters: z.number().int().min(1, 'Mínimo 1').max(30),
  copilotMinRaters: z.number().int().min(1, 'Mínimo 1').max(30),
})

export type VotingEventRulesFormData = z.infer<typeof votingEventRulesSchema>
