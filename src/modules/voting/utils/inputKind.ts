import type { InputKind } from '../types/voting'
import { normalizePersonName } from './personName'

export function inferInputKind(name: string): InputKind {
  const key = normalizePersonName(name)
  if (key.startsWith('uso do copilot') || key.startsWith('uso do microsoft copilot')) return 'rubric'
  if (key.startsWith('trabalho em equipe') || key.startsWith('organizacao da equipe')) return 'attendance'
  if (key.startsWith('integracao com os lider') || key.startsWith('interacao com a bancada')) return 'questions'
  return 'score'
}

export function formatImportance(weight: number): string {
  return `vale ${weight}%`
}
