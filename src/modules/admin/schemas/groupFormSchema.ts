import { z } from 'zod'

export const groupFormSchema = z.object({
  name: z.string().trim().min(1, 'Campo obrigatório'),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Escolha uma cor'),
})

export type GroupFormData = z.infer<typeof groupFormSchema>
