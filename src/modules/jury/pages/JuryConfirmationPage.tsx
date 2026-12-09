import { useParams } from 'react-router-dom'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { Card } from '../../../global/components/Card'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { useGroups } from '../../voting/hooks/useVotingData'
import { JuryLayout } from '../components/JuryLayout'
import { useJury } from '../context/JuryContext'
import { useEvaluationSummary } from '../hooks/useEvaluationSummary'

export default function JuryConfirmationPage() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const groups = useGroups()
  const { submittedGroupIds } = useJury()
  const { selectedGroup } = useEvaluationSummary()

  const footer = (
    <ButtonLink to={juryPaths.groups(votingSlug)} fullWidth>
      {'Avaliar outro grupo  →'}
    </ButtonLink>
  )

  return (
    <JuryLayout footer={footer} contentClassName="pt-[18px]">
      <div className="flex flex-col items-start gap-5 pt-[100px]">
        <div
          aria-hidden="true"
          className="flex size-16 items-center justify-center rounded-full bg-success-soft text-fs32 font-semibold text-success"
        >
          ✓
        </div>

        <h1 className="text-fs28 font-bold text-ink">Avaliação enviada!</h1>
        <p className="whitespace-pre-line text-fs14 text-muted">
          {'Obrigado por compartilhar seu olhar.\nSua participação faz a diferença.'}
        </p>

        <Card className="flex w-full flex-col gap-2 p-5 shadow-none">
          <p className="text-fs9 font-semibold text-muted">GRUPO AVALIADO</p>
          <p className="text-fs18 font-semibold text-ink">{selectedGroup.name}</p>
          <p className="whitespace-pre text-fs11 text-success">{'✓  Envio confirmado'}</p>
        </Card>

        <p className="text-fs13 text-muted">
          <span className="font-bold text-brand">{submittedGroupIds.length}</span>
          {` de ${groups.length} grupos avaliados`}
        </p>

        <p className="text-fs12 text-muted">Você pode continuar avaliando os demais grupos.</p>
      </div>
    </JuryLayout>
  )
}
