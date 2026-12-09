import clsx from 'clsx'
import { NavLink } from 'react-router-dom'
import { adminPaths, type VotingStep } from '../../../routes/paths'

interface VotingTab {
  label: string
  step: VotingStep
}

const VOTING_TABS: VotingTab[] = [
  { label: 'Configurações', step: 'configurar' },
  { label: 'Grupos', step: 'grupos' },
  { label: 'Critérios e regras', step: 'criterios' },
  { label: 'Compartilhar', step: 'compartilhar' },
  { label: 'Resultados', step: 'resultados' },
]

export function VotingTabs({ votingId }: { votingId: string }) {
  return (
    <nav aria-label="Etapas da votação" className="flex items-start gap-[26px] border-b border-line pb-[15px]">
      {VOTING_TABS.map(({ label, step }) => (
        <NavLink
          key={step}
          to={adminPaths.votingStep(votingId, step)}
          className={({ isActive }) =>
            clsx(
              'pb-2 pt-[5px] text-fs13',
              isActive ? 'border-b-2 border-brand font-semibold text-brand-dark' : 'text-muted hover:text-ink',
            )
          }
        >
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
