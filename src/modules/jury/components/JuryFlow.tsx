import { Suspense } from 'react'
import { Outlet, useParams } from 'react-router-dom'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { VotingSessionProvider } from '../../voting/context/VotingSessionProvider'
import { JuryEventGate } from './JuryEventGate'
import { JuryProvider } from '../context/JuryProvider'

/** Mantém o estado do jurado (identificação, notas e envios) entre as telas do fluxo. */
export function JuryFlow() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()

  return (
    <Suspense fallback={null}>
      <VotingSessionProvider votingId={votingSlug}>
        <JuryEventGate votingId={votingSlug}>
          <JuryProvider votingId={votingSlug}>
            <Outlet />
          </JuryProvider>
        </JuryEventGate>
      </VotingSessionProvider>
    </Suspense>
  )
}
