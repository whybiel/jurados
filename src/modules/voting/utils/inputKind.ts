import type { InputKind } from '../types/voting'
import { normalizePersonName } from './personName'

export function inferInputKind(name: string): InputKind {
  const key = normalizePersonName(name)
  if (key.startsWith('uso do copilot')) return 'rubric'
  if (key.startsWith('trabalho em equipe')) return 'attendance'
  if (key.startsWith('integracao com os lider')) return 'questions'
  return 'score'
}

export function formatImportance(weight: number): string {
  return `vale ${weight}%`
}
