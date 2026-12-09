import { Component, Suspense, type ReactNode } from 'react'
import { Link, Outlet, useParams } from 'react-router-dom'
import { StatusChip } from '../../../global/components/StatusChip'
import { adminPaths } from '../../../routes/paths'
import { VotingSessionProvider } from '../../voting/context/VotingSessionProvider'
import { useVotingSession } from '../../voting/context/VotingSessionContext'
import { useVoting } from '../../voting/hooks/useVotingData'
import { VOTING_STATUS_LABEL } from '../../voting/types/voting'
import { VotingTabs } from './VotingTabs'

function VotingLayoutContent({ votingId }: { votingId: string }) {
  const voting = useVoting(votingId)

  return (
    <VotingSessionProvider votingId={votingId}>
      <VotingHeading statusLabel={VOTING_STATUS_LABEL[voting.status]} votingId={voting.id} />
      <Suspense fallback={null}>
        <Outlet />
      </Suspense>
    </VotingSessionProvider>
  )
}

function VotingHeading({ statusLabel, votingId }: { statusLabel: string; votingId: string }) {
  const { votingName } = useVotingSession()

  return (
    <div className="flex flex-col gap-6">
      <p className="text-fs10 font-semibold text-muted">VOTAÇÃO</p>

      <div className="flex items-center gap-4">
        <h1 className="flex-1 text-fs28 font-semibold text-ink">{votingName}</h1>
        <StatusChip label={statusLabel} />
      </div>

      <p className="text-fs13 text-muted">
        Organize os participantes, ajuste as regras e acompanhe cada avaliação.
      </p>

      <VotingTabs votingId={votingId} />
    </div>
  )
}

class VotingLoadBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children

    return (
      <div className="flex max-w-[520px] flex-col gap-3">
        <h1 className="text-fs24 font-semibold text-ink">Votação não encontrada</h1>
        <p className="text-fs13 text-muted">Esse endereço não corresponde a uma das suas votações.</p>
        <Link to={adminPaths.votings} className="text-fs13 font-medium text-brand-dark">
          Voltar para minhas votações
        </Link>
      </div>
    )
  }
}

export function VotingLayout() {
  const { votingId = '' } = useParams()

  return (
    <VotingLoadBoundary key={votingId}>
      <Suspense fallback={null}>
        <VotingLayoutContent votingId={votingId} />
      </Suspense>
    </VotingLoadBoundary>
  )
}
