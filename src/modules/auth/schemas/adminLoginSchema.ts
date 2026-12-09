import { z } from 'zod'

export const adminLoginSchema = z.object({
  email: z.string().trim().email('Informe um e-mail válido'),
})

export type AdminLoginFormData = z.infer<typeof adminLoginSchema>
