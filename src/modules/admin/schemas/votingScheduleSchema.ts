import { z } from 'zod'

export const votingScheduleSchema = z
  .object({
    name: z.string().trim().min(1, 'Campo obrigatório'),
    description: z.string().trim(),
    startsAt: z.string(),
    endsAt: z.string(),
  })
  .superRefine((value, context) => {
    const hasStart = value.startsAt.trim().length > 0
    const hasEnd = value.endsAt.trim().length > 0

    if (hasStart !== hasEnd) {
      context.addIssue({
        code: 'custom',
        path: [hasStart ? 'endsAt' : 'startsAt'],
        message: 'Informe início e encerramento.',
      })
      return
    }

    if (!hasStart || !hasEnd) return

    const start = new Date(value.startsAt).getTime()
    const end = new Date(value.endsAt).getTime()
    if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
      context.addIssue({
        code: 'custom',
        path: ['endsAt'],
        message: 'O encerramento precisa ser depois do início.',
      })
    }
  })

export type VotingScheduleFormData = z.infer<typeof votingScheduleSchema>
