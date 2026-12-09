import { Link } from 'react-router-dom'
import { Card } from '../../../global/components/Card'
import { adminPaths } from '../../../routes/paths'
import { VOTING_STATUS_LABEL, type Voting } from '../../voting/types/voting'

interface OtherVotingsCardProps {
  votings: Voting[]
}

export function OtherVotingsCard({ votings }: OtherVotingsCardProps) {
  return (
    <Card className="flex flex-col gap-3 p-6">
      <div className="flex gap-3">
        <h3 className="flex-1 text-fs16 font-semibold text-ink">Outras votações</h3>
        <p className="text-fs11 text-muted">{votings.length} votações</p>
      </div>

      <ul className="flex flex-col gap-3">
        {votings.map((voting) => (
          <li key={voting.id}>
            <Link
              to={adminPaths.votingStep(voting.id, 'configurar')}
              className="-mx-2 flex items-center gap-5 rounded-control px-2 py-[13px] transition-colors hover:bg-surface"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
                <p className="text-fs13 font-medium text-ink">{voting.name}</p>
                <p className="text-fs11 text-muted">
                  {voting.groupCount} {voting.entryLabel} · {voting.criterionCount} critérios
                </p>
              </div>
              <p className="text-fs11 text-muted">{VOTING_STATUS_LABEL[voting.status]}</p>
              <p className="text-fs12 font-medium text-brand-dark">Gerenciar</p>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}
