import { Navigate, useParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { CriterionScoreCard } from '../components/CriterionScoreCard'
import { JuryLayout } from '../components/JuryLayout'
import { RubricScoreCard } from '../components/RubricScoreCard'
import { useJury } from '../context/JuryContext'
import { useEvaluationSummary } from '../hooks/useEvaluationSummary'

const EMPTY_DRAFT = { score: null, abstained: false, promptText: '', justification: '', items: {} }

export default function JuryEvaluationPage() {
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const { participant, drafts, submittedGroupIds, selectedGroupId, selectScore, setAbstained, setPromptText, setJustification, setItemScore } =
    useJury()
  const { selectedGroup, criteria, scoredCount, isComplete } = useEvaluationSummary()

  if (participant.profile === 'gestores') {
    return <Navigate to={juryPaths.doubts(votingSlug)} replace />
  }

  if (selectedGroupId && submittedGroupIds.includes(selectedGroupId)) {
    return <Navigate to={juryPaths.groups(votingSlug)} replace />
  }

  const footer = (
    <div className="flex flex-col gap-[10px]">
      <p className={isComplete ? 'text-fs11 text-success' : 'text-fs11 text-muted'}>
        {isComplete
          ? `${scoredCount} de ${criteria.length} pontos avaliados`
          : `Defina os ${criteria.length} pontos para continuar.`}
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
          <p className="text-fs13 text-muted">Dê uma nota de 1 a 10 em cada ponto avaliado.</p>
        </header>

        <ul className="flex flex-col gap-[18px]">
          {criteria.map((criterion) => {
            const draft = drafts[criterion.id] ?? EMPTY_DRAFT
            if (criterion.inputKind === 'rubric') {
              return (
                <RubricScoreCard
                  key={criterion.id}
                  criterion={criterion}
                  draft={draft}
                  onItemScore={setItemScore}
                  onPromptText={setPromptText}
                  onJustification={setJustification}
                />
              )
            }
            return (
              <CriterionScoreCard
                key={criterion.id}
                criterion={criterion}
                score={draft.score}
                abstained={draft.abstained}
                onSelectScore={selectScore}
                onAbstain={criterion.inputKind === 'attendance' ? setAbstained : undefined}
              />
            )
          })}
        </ul>
      </div>
    </JuryLayout>
  )
}
