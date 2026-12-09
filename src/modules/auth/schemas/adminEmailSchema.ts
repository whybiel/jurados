import { z } from 'zod'

export const adminEmailSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido'),
})

export type AdminEmailFormData = z.infer<typeof adminEmailSchema>
