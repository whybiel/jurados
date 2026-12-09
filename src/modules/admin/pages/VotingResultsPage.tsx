import { useParams } from 'react-router-dom'
import { SectionIntro } from '../../../global/components/SectionIntro'
import { useLiveVotingResults } from '../../voting/hooks/useLiveVotingResults'
import { JuryParticipationCard } from '../components/JuryParticipationCard'
import { RankingCard } from '../components/RankingCard'
import { ResetVotingCard } from '../components/ResetVotingCard'
import { ResultMetricCard } from '../components/ResultMetricCard'

export default function VotingResultsPage() {
  const { votingId = '' } = useParams()
  const { results, refresh } = useLiveVotingResults(votingId)

  return (
    <>
      <div className="flex items-start justify-between gap-4">
        <SectionIntro
          title="Cada avaliação conta."
          description="Acompanhe a classificação e o andamento da participação."
        />
        <p className="whitespace-pre text-fs12 font-medium text-success">{'●  Resultado parcial'}</p>
      </div>

      <section aria-label="Indicadores de resultados" className="grid grid-cols-3 gap-4">
        <ResultMetricCard
          value={`${results.finishedJuryCount} de ${results.totalJuryCount}`}
          label="Jurados que finalizaram"
        />
        <ResultMetricCard value={String(results.receivedEvaluationCount)} label="Avaliações de grupos recebidas" />
        <ResultMetricCard value={String(results.groupCount)} label="Grupos na disputa" />
      </section>

      <div className="grid grid-cols-[minmax(0,704fr)_minmax(0,416fr)] items-start gap-6">
        <RankingCard ranking={results.ranking} />
        <JuryParticipationCard results={results} />
      </div>

      <ResetVotingCard votingId={votingId} onReset={refresh} />
    </>
  )
}
