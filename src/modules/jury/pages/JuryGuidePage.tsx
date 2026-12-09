import { useParams } from 'react-router-dom'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { useProfileCriteria } from '../hooks/useProfileCriteria'
import { JuryHeading } from '../components/JuryHeading'
import { JuryLayout } from '../components/JuryLayout'

export default function JuryGuidePage() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const criteria = useProfileCriteria()
  const equalWeights = criteria.length > 0 && criteria.every((criterion) => criterion.weight === criteria[0].weight)

  const guideSteps = [
    {
      position: '01',
      title: 'Dê uma nota de 1 a 10',
      description: `Toque na nota de cada um dos ${criteria.length} critérios.`,
    },
    {
      position: '02',
      title: equalWeights ? 'Todos os critérios têm o mesmo peso' : 'Cada critério tem o seu peso',
      description: `${
        equalWeights
          ? `${criteria.map((criterion) => criterion.name).join(', ')} valem ${criteria[0]?.weight ?? 0}% cada.`
          : `${criteria.map((criterion) => `${criterion.name} (${criterion.weight}%)`).join(', ')}.`
      } A nota oficial do grupo soma os três perfis pelo peso total.`,
    },
    {
      position: '03',
      title: 'Revise antes de enviar',
      description: 'Você pode ajustar as notas até confirmar. Depois, a avaliação fica finalizada.',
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
        <JuryHeading eyebrow="ANTES DE COMEÇAR" title={'Avalie com calma.\nCada critério importa.'} />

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
