import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { SectionIntro } from '../../../global/components/SectionIntro'
import { adminPaths } from '../../../routes/paths'
import { useVotingSession } from '../../voting/context/VotingSessionContext'
import { CriteriaListCard } from '../components/CriteriaListCard'
import { ScoringRulesCard } from '../components/ScoringRulesCard'

export default function VotingCriteriaPage() {
  const navigate = useNavigate()
  const { votingId = '' } = useParams()
  const { criteria, scoringRule, updateCriterion, addCriterion, removeCriterion, updateScoringRule } =
    useVotingSession()
  const [feedback, setFeedback] = useState<string | null>(null)

  const totalWeight = useMemo(
    () => criteria.reduce((sum, criterion) => sum + Number(criterion.weight), 0),
    [criteria],
  )
  const hasInvalidFields = criteria.some(
    (criterion) => !criterion.name.trim() || !criterion.description.trim(),
  )

  const handleSaveAndShare = () => {
    if (hasInvalidFields) {
      setFeedback('Preencha nome e descrição de todos os pontos avaliados.')
      return
    }
    if (totalWeight !== 100) {
      setFeedback(`A soma dos pesos precisa ser 100% (atual: ${totalWeight}%).`)
      return
    }
    setFeedback(null)
    navigate(adminPaths.votingStep(votingId, 'compartilhar'))
  }

  return (
    <>
      <SectionIntro
        title="Uma avaliação justa começa aqui"
        description="Defina os pontos avaliados e a importância de cada um na pontuação final."
      />

      <div className="grid grid-cols-[minmax(0,704fr)_minmax(0,416fr)] items-start gap-6">
        <CriteriaListCard
          criteria={criteria}
          onChangeCriterion={updateCriterion}
          onAddCriterion={() => addCriterion()}
          onRemoveCriterion={removeCriterion}
        />
        <ScoringRulesCard rule={scoringRule} onChange={updateScoringRule} />
      </div>

      {feedback ? <p className="text-fs12 font-medium text-brand-dark">{feedback}</p> : null}

      <div className="flex items-center justify-between">
        <ButtonLink variant="secondary" size="sm" to={adminPaths.votingStep(votingId, 'grupos')}>
          {'←  Voltar para grupos'}
        </ButtonLink>
        <Button onClick={handleSaveAndShare}>{'Salvar e compartilhar  →'}</Button>
      </div>
    </>
  )
}
