import { Navigate, useParams } from 'react-router-dom'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { FINAL_SCORE_CAPTION } from '../../voting/constants/evaluatorProfiles'
import { formatImportance } from '../../voting/utils/inputKind'
import { useJury } from '../context/JuryContext'
import { useProfileCriteria } from '../hooks/useProfileCriteria'
import { JuryHeading } from '../components/JuryHeading'
import { JuryLayout } from '../components/JuryLayout'

export default function JuryGuidePage() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const { participant } = useJury()
  const criteria = useProfileCriteria()

  if (participant.profile === 'gestores') {
    return <Navigate to={juryPaths.doubts(votingSlug)} replace />
  }

  const guideSteps = [
    {
      position: '01',
      title: 'Dê uma nota de 1 a 10',
      description: '1–3 não atende, 4–6 atende parcialmente, 7–8 atende bem, 9–10 excelente.',
    },
    {
      position: '02',
      title: 'Cada ponto tem a sua importância',
      description: `${criteria
        .map((criterion) => `${criterion.name} (${formatImportance(criterion.weight)})`)
        .join(', ')}. ${FINAL_SCORE_CAPTION}`,
    },
    {
      position: '03',
      title: 'Revise antes de enviar',
      description: 'Você pode ajustar as notas até confirmar. Depois, só o admin libera uma correção.',
    },
  ]

  return (
    <JuryLayout
      backTo={juryPaths.identification(votingSlug)}
      backLabel="←  Voltar"
      footer={
        <ButtonLink to={juryPaths.groups(votingSlug)} fullWidth>
          {'Escolher um grupo  →'}
        </ButtonLink>
      }
    >
      <div className="flex flex-col gap-[18px]">
        <JuryHeading eyebrow="ANTES DE COMEÇAR" title={'Avalie com calma.\nCada ponto importa.'} />

        <ol className="flex flex-col gap-6">
          {guideSteps.map(({ position, title, description }) => (
            <li key={position} className="flex items-start gap-[14px]">
              <span className="text-fs12 font-semibold text-brand-dark">{position}</span>
              <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
                <p className="text-fs14 font-semibold text-ink">{title}</p>
                <p className="text-fs12 text-muted">{description}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </JuryLayout>
  )
}
