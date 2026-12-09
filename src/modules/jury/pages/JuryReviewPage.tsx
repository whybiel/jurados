import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { JuryHeading } from '../components/JuryHeading'
import { JuryLayout } from '../components/JuryLayout'
import { JurySubmittingOverlay } from '../components/JurySubmittingOverlay'
import { ReviewSummaryCard } from '../components/ReviewSummaryCard'
import { useJury } from '../context/JuryContext'
import { useEvaluationSummary } from '../hooks/useEvaluationSummary'

export default function JuryReviewPage() {
  const navigate = useNavigate()
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const { scores, submitCurrentEvaluation } = useJury()
  const { selectedGroup, criteria, averageScore, isComplete } = useEvaluationSummary()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleConfirmEvaluation = async () => {
    setIsSubmitting(true)
    try {
      await submitCurrentEvaluation()
      navigate(juryPaths.confirmation(votingSlug))
    } catch {
      setIsSubmitting(false)
    }
  }

  const footer = (
    <div className="flex flex-col gap-3">
      <Button
        fullWidth
        disabled={!isComplete || isSubmitting}
        isLoading={isSubmitting}
        loadingLabel="Enviando avaliação"
        onClick={handleConfirmEvaluation}
      >
        Confirmar e enviar avaliação
      </Button>
      <Link
        to={juryPaths.evaluate(votingSlug)}
        className="whitespace-pre py-2 text-center text-fs12 font-medium text-muted transition-colors hover:text-ink"
      >
        {'←  Ajustar minhas notas'}
      </Link>
    </div>
  )

  return (
    <>
      <JuryLayout footer={footer} contentClassName="pt-[26px]">
        <div className="flex flex-col gap-5">
          <JuryHeading eyebrow="ÚLTIMO PASSO" title={'Tudo certo com\na sua avaliação?'} className="gap-5" />
          <p className="text-fs13 text-muted">Confira suas notas antes de confirmar.</p>

          <ReviewSummaryCard
            groupName={selectedGroup.name}
            criteria={criteria}
            scores={scores}
            averageScore={averageScore}
          />

          <section className="flex flex-col gap-2 rounded-card bg-brand-soft px-4 py-[14px]">
            <h2 className="text-fs12 font-semibold text-brand-dark">Confira com atenção</h2>
            <p className="text-fs12 text-muted">Depois do envio, você não poderá editar esta avaliação.</p>
          </section>
        </div>
      </JuryLayout>

      <JurySubmittingOverlay open={isSubmitting} />
    </>
  )
}
