import { Component, Suspense, type ReactNode } from 'react'
import { useMatch, useNavigate } from 'react-router-dom'
import { BellIcon } from '../../../global/components/icons/BellIcon'
import { adminPaths } from '../../../routes/paths'
import { useAdminAuth } from '../../auth/hooks/useAdminAuth'
import { useVoting } from '../../voting/hooks/useVotingData'

function VotingBreadcrumb({ votingId }: { votingId: string }) {
  const voting = useVoting(votingId)
  return <p className="whitespace-pre text-fs13 text-muted">{`Minhas votações  /  ${voting.name}`}</p>
}

class BreadcrumbBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true }
  }

  render() {
    if (this.state.failed) return <p className="text-fs13 text-muted">Minhas votações</p>
    return this.props.children
  }
}

export function AdminTopbar() {
  const navigate = useNavigate()
  const votingMatch = useMatch('/admin/votacoes/:votingId/*')
  const votingId = votingMatch?.params.votingId
  const { session, logout, isMockAuth } = useAdminAuth()

  const handleLogout = async () => {
    await logout()
    navigate(adminPaths.login, { replace: true })
  }

  return (
    <header className="flex h-[80px] shrink-0 items-center justify-between bg-white px-10">
      {votingId ? (
        <BreadcrumbBoundary key={votingId}>
          <Suspense fallback={<p className="text-fs13 text-muted">Minhas votações</p>}>
            <VotingBreadcrumb votingId={votingId} />
          </Suspense>
        </BreadcrumbBoundary>
      ) : (
        <p className="text-fs13 text-muted">Seu espaço de decisões</p>
      )}

      <div className="flex items-center gap-5 text-muted">
        <BellIcon />
        <span className="text-fs13 font-medium text-ink">{session?.email ?? 'Administrador'}</span>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="text-fs12 font-medium text-muted transition-colors hover:text-ink"
        >
          {isMockAuth ? 'Sair (mock)' : 'Sair'}
        </button>
      </div>
    </header>
  )
}
