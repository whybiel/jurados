import { z } from 'zod'

export const votingStatusSchema = z.enum(['in_progress', 'closed', 'draft'])

export const votingSchema = z.object({
  id: z.string().min(1),
  code: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string(),
  description: z.string(),
  status: votingStatusSchema,
  entryLabel: z.enum(['grupos', 'participantes']),
  groupCount: z.number().int().nonnegative(),
  criterionCount: z.number().int().nonnegative(),
  juryCount: z.number().int().nonnegative(),
  completedJuryCount: z.number().int().nonnegative(),
  startsAt: z.string(),
  endsAt: z.string(),
  accessMode: z.string(),
  shortCode: z.string().default(''),
  bancaMinRaters: z.number().int().positive().default(3),
  copilotMinRaters: z.number().int().positive().default(2),
})

export const groupSchema = z.object({
  id: z.string().min(1),
  position: z.string().min(1),
  name: z.string().min(1),
  tagline: z.string(),
  modality: z.string(),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Cor inválida'),
  isActive: z.boolean(),
})

export const inputKindSchema = z.enum(['score', 'rubric', 'attendance', 'questions'])

export const criterionQuestionSchema = z.object({
  id: z.string().min(1),
  prompt: z.string(),
  weight: z.number().min(0).max(100),
  position: z.number().int(),
})

export const criterionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  weight: z.number().min(0).max(100),
  evaluatorProfile: z.enum(['banca', 'mentores', 'gestores']),
  inputKind: inputKindSchema.default('score'),
  questions: z.array(criterionQuestionSchema).default([]),
})

export const scoringRuleSchema = z.object({
  scale: z.string(),
  interval: z.string(),
  calculation: z.string(),
})

export const groupRankingSchema = z.object({
  groupId: z.string().min(1),
  position: z.string().min(1),
  name: z.string().min(1),
  averageScore: z.number().min(0).max(10),
  consultationCount: z.number().int().nonnegative().default(0),
  isProvisional: z.boolean().default(false),
})

export const juryProgressSchema = z.object({
  participantId: z.string().default(''),
  name: z.string().min(1),
  profile: z.enum(['banca', 'mentores', 'gestores']).default('banca'),
  evaluatedGroupCount: z.number().int().nonnegative().default(0),
  activeGroupCount: z.number().int().nonnegative().default(0),
  isCompleted: z.boolean(),
  hasEntered: z.boolean().default(true),
  projectName: z.string().default(''),
})

export const votingResultsSchema = z.object({
  finishedJuryCount: z.number().int().nonnegative(),
  totalJuryCount: z.number().int().nonnegative(),
  receivedEvaluationCount: z.number().int().nonnegative(),
  groupCount: z.number().int().nonnegative(),
  ranking: z.array(groupRankingSchema),
  juryProgress: z.array(juryProgressSchema),
  hiddenJuryCount: z.number().int().nonnegative(),
  closingNotice: z.string(),
  isProvisional: z.boolean().default(true),
  baseBancaCount: z.number().int().nonnegative().default(0),
  baseMentorCount: z.number().int().nonnegative().default(0),
  baseManagerCount: z.number().int().nonnegative().default(0),
  bancaMinRaters: z.number().int().positive().default(3),
  copilotMinRaters: z.number().int().positive().default(2),
  minimumsRelaxed: z.boolean().default(false),
})
