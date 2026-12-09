import { useMemo } from 'react'
import { useCriteria } from '../../voting/hooks/useVotingData'
import { useJury } from '../context/JuryContext'

/** Critérios que o perfil escolhido pelo jurado pode avaliar. */
export function useProfileCriteria() {
  const criteria = useCriteria()
  const { participant } = useJury()

  return useMemo(
    () => criteria.filter((criterion) => criterion.evaluatorProfile === participant.profile),
    [criteria, participant.profile],
  )
}
