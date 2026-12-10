import { useParams } from 'react-router-dom'
import { useVoting } from '../../voting/hooks/useVotingData'
import { ExpectedJurorsCard } from '../components/ExpectedJurorsCard'
import { QrCodeCard } from '../components/QrCodeCard'
import { ShareLinkCard } from '../components/ShareLinkCard'

export default function VotingSharePage() {
  const { votingId = '' } = useParams()
  const voting = useVoting(votingId)

  return (
    <>
      <h2 className="text-fs21 font-semibold text-ink">Convide os olhares que fazem a diferença</h2>
      <p className="text-fs13 text-muted">Compartilhe o acesso. O jurado se identifica e já pode começar.</p>

      <div className="grid grid-cols-[minmax(0,704fr)_minmax(0,416fr)] items-start gap-6">
        <ShareLinkCard voting={voting} />
        <QrCodeCard voting={voting} />
      </div>

      <ExpectedJurorsCard votingId={votingId} />
    </>
  )
}
