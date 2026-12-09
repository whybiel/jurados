import { juryPaths } from '../../../routes/paths'

export function buildJuryAccessLink(votingId: string): string {
  const path = juryPaths.identification(votingId)
  if (typeof window === 'undefined') return path
  return `${window.location.origin}${path}`
}
