import clsx from 'clsx'
import { Suspense, type ComponentType } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { ChartIcon } from '../../../global/components/icons/ChartIcon'
import { GridIcon } from '../../../global/components/icons/GridIcon'
import { Logo } from '../../../global/components/Logo'
import { adminPaths } from '../../../routes/paths'
import { useVotings } from '../../voting/hooks/useVotingData'

interface NavigationItem {
  label: string
  to: string
  Icon: ComponentType<{ className?: string }>
  isActive: boolean
}

function ResultsNavigationItem({ isActive }: { isActive: boolean }) {
  const { votingId } = useParams()
  const votings = useVotings()
  const currentVoting = votings.find((voting) => voting.id === votingId)
  const resultsVoting = currentVoting ?? votings.find((voting) => voting.status === 'in_progress') ?? votings[0]

  if (!resultsVoting) return null

  return (
    <SidebarLink
      label="Resultados"
      to={adminPaths.votingStep(resultsVoting.id, 'resultados')}
      Icon={ChartIcon}
      isActive={isActive}
    />
  )
}

function SidebarLink({ label, to, Icon, isActive }: NavigationItem) {
  return (
    <Link
      to={to}
      aria-current={isActive ? 'page' : undefined}
      className={clsx(
        'flex items-center gap-3 rounded-control p-3 text-fs13 font-medium transition-colors',
        isActive ? 'bg-brand-soft text-brand-dark' : 'text-muted hover:bg-surface hover:text-ink',
      )}
    >
      <Icon />
      {label}
    </Link>
  )
}

export function AdminSidebar() {
  const { pathname } = useLocation()
  const isResultsRoute = pathname.endsWith('/resultados')

  return (
    <aside className="sticky top-0 flex h-screen w-[216px] shrink-0 flex-col items-start gap-[34px] bg-white px-5 pb-7 pt-[35px]">
      <Link to={adminPaths.votings} aria-label="vota. - início">
        <Logo size="lg" />
      </Link>
      <p className="text-fs9 font-semibold text-muted">PAINEL ADMINISTRATIVO</p>

      <nav aria-label="Menu principal" className="flex w-full flex-col gap-2">
        <SidebarLink
          label="Minhas votações"
          to={adminPaths.votings}
          Icon={GridIcon}
          isActive={!isResultsRoute}
        />
        <Suspense fallback={null}>
          <ResultsNavigationItem isActive={isResultsRoute} />
        </Suspense>
      </nav>

      <div className="mt-auto flex flex-col items-start gap-2">
        <p className="text-fs11 text-muted">Feito para decidir melhor.</p>
        <p className="rounded-[6px] bg-neutral-soft px-[9px] py-[6px] text-fs9 text-muted">
          Painel · vota.
        </p>
      </div>
    </aside>
  )
}
