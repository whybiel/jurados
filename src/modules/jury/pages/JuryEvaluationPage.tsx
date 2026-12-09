import { useParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { CriterionScoreCard } from '../components/CriterionScoreCard'
import { JuryLayout } from '../components/JuryLayout'
import { useJury } from '../context/JuryContext'
import { useEvaluationSummary } from '../hooks/useEvaluationSummary'

export default function JuryEvaluationPage() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const { scores, selectScore } = useJury()
  const { selectedGroup, criteria, scoredCount, isComplete } = useEvaluationSummary()

  const footer = (
    <div className="flex flex-col gap-[10px]">
      <p className={isComplete ? 'text-fs11 text-success' : 'text-fs11 text-muted'}>
        {isComplete
          ? `${scoredCount} de ${criteria.length} critérios avaliados`
          : `Defina as ${criteria.length} notas para continuar.`}
      </p>
      {isComplete ? (
        <ButtonLink to={juryPaths.review(votingSlug)} fullWidth>
          {'Revisar avaliação  →'}
        </ButtonLink>
      ) : (
        <Button disabled fullWidth>
          {'Revisar avaliação  →'}
        </Button>
      )}
    </div>
  )

  return (
    <JuryLayout backTo={juryPaths.groups(votingSlug)} footer={footer}>
      <div className="flex flex-col gap-[18px]">
        <header className="flex flex-col gap-1">
          <p className="text-fs10 font-semibold text-brand">SUA AVALIAÇÃO</p>
          <h1 className="text-fs25 font-bold text-ink">{selectedGroup.name}</h1>
          <p className="text-fs13 text-muted">Atribua uma nota para cada critério.</p>
        </header>

        <ul className="flex flex-col gap-[18px]">
          {criteria.map((criterion) => (
            <CriterionScoreCard
              key={criterion.id}
              criterion={criterion}
              score={scores[criterion.id] ?? null}
              onSelectScore={selectScore}
            />
          ))}
        </ul>
      </div>
    </JuryLayout>
  )
}
