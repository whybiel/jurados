import { z } from 'zod'

/** Exige nome e pelo menos um sobrenome, e o papel com que a pessoa avalia. */
export const identificationSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Campo obrigatório')
      .refine((value) => value.split(/\s+/).filter(Boolean).length >= 2, {
        message: 'Informe nome e sobrenome',
      }),
    profile: z.enum(['banca', 'mentores', 'gestores'], { error: 'Escolha um papel' }),
    projectName: z.string().trim().default(''),
  })
