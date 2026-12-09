import { z } from 'zod'

export const createVotingSchema = z.object({
  name: z.string().trim().min(1, 'Campo obrigatório'),
})

export type CreateVotingFormData = z.infer<typeof createVotingSchema>
