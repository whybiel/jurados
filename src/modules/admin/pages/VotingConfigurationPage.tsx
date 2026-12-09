import { useParams } from 'react-router-dom'
import { useVoting } from '../../voting/hooks/useVotingData'
import { SetupGuideCard } from '../components/SetupGuideCard'
import { VotingInfoCard } from '../components/VotingInfoCard'

export default function VotingConfigurationPage() {
  const { votingId = '' } = useParams()
  const voting = useVoting(votingId)

  return (
    <div className="grid grid-cols-[minmax(0,704fr)_minmax(0,416fr)] items-start gap-6">
      <VotingInfoCard voting={voting} />
      <SetupGuideCard />
    </div>
  )
}
