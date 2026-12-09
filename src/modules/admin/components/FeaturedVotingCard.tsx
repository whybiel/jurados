import { ButtonLink } from '../../../global/components/ButtonLink'
import { Card } from '../../../global/components/Card'
import { ProgressBar } from '../../../global/components/ProgressBar'
import { StatusChip } from '../../../global/components/StatusChip'
import { adminPaths } from '../../../routes/paths'
import { VOTING_STATUS_LABEL, type Voting } from '../../voting/types/voting'

interface FeaturedVotingCardProps {
  voting: Voting
  completionPercentage: number
}

export function FeaturedVotingCard({ voting, completionPercentage }: FeaturedVotingCardProps) {
  const progressSummary = `${voting.completedJuryCount} de ${voting.juryCount} jurados · ${completionPercentage}%`

  return (
    <Card className="flex flex-col gap-5 px-6 py-7 transition-shadow hover:shadow-[0px_8px_24px_rgba(20,18,31,0.06)]">
      <div className="flex items-center gap-6">
        <div className="rounded-[14px] bg-brand-soft px-[19px] py-[15px] text-fs24 font-semibold text-brand-dark">
          {voting.code}
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <h3 className="text-fs21 font-semibold text-ink">{voting.name}</h3>
          <p className="text-fs13 text-muted">{voting.tagline}</p>
        </div>
        <StatusChip label={VOTING_STATUS_LABEL[voting.status]} size="lg" />
      </div>

      <ul className="flex gap-7 text-fs12 text-muted">
        <li>{voting.groupCount} grupos</li>
        <li>{voting.criterionCount} critérios</li>
        <li>{voting.juryCount} jurados</li>
      </ul>

      <div className="flex flex-col gap-2">
        <div className="flex gap-3 text-fs12">
          <p className="flex-1 text-muted">Avaliações recebidas</p>
          <p className="font-medium text-ink">{progressSummary}</p>
        </div>
        <ProgressBar value={completionPercentage} label="Avaliações recebidas" />
      </div>

      <div className="flex gap-[10px]">
        <ButtonLink to={adminPaths.votingStep(voting.id, 'configurar')}>{'Gerenciar votação  →'}</ButtonLink>
        <ButtonLink variant="secondary" to={adminPaths.votingStep(voting.id, 'compartilhar')}>
          Compartilhar
        </ButtonLink>
        <ButtonLink variant="secondary" to={adminPaths.votingStep(voting.id, 'resultados')}>
          Ver resultados
        </ButtonLink>
      </div>
    </Card>
  )
}
