import { z } from 'zod'

export const criterionFormSchema = z.object({
  name: z.string().trim().min(1, 'Campo obrigatório'),
  description: z.string().trim().min(1, 'Campo obrigatório'),
  weight: z.coerce.number().min(0, 'Mínimo 0').max(100, 'Máximo 100'),
  evaluatorProfile: z.enum(['banca', 'mentores', 'gestores']).optional(),
})

export type CriterionFormData = z.infer<typeof criterionFormSchema>

export const criteriaListSchema = z
  .array(
    z.object({
      id: z.string().min(1),
      name: z.string().trim().min(1, 'Campo obrigatório'),
      description: z.string().trim().min(1, 'Campo obrigatório'),
      weight: z.coerce.number().min(0).max(100),
    }),
  )
  .min(1, 'Inclua ao menos um critério')
  .superRefine((criteria, context) => {
    const totalWeight = criteria.reduce((sum, criterion) => sum + Number(criterion.weight), 0)
    if (totalWeight !== 100) {
      context.addIssue({
        code: 'custom',
        message: `A soma dos pesos deve ser 100% (atual: ${totalWeight}%)`,
      })
    }
  })
