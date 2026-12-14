import { useParams } from 'react-router-dom'
import { SectionIntro } from '../../../global/components/SectionIntro'
import { useLiveVotingResults } from '../../voting/hooks/useLiveVotingResults'
import { ExportBackupCard } from '../components/ExportBackupCard'
import { JuryParticipationCard } from '../components/JuryParticipationCard'
import { ParticipantAdminCard } from '../components/ParticipantAdminCard'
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
        <p className={results.isProvisional ? 'text-fs12 font-medium text-brand-dark' : 'text-fs12 font-medium text-success'}>
          {results.isProvisional ? '●  Resultado provisório' : '●  Resultado final'}
        </p>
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
        <RankingCard
          ranking={results.ranking}
          isProvisional={results.isProvisional}
          minimumsRelaxed={results.minimumsRelaxed}
          bancaMinRaters={results.bancaMinRaters}
          copilotMinRaters={results.copilotMinRaters}
        />
        <JuryParticipationCard results={results} />
      </div>

      <ExportBackupCard votingId={votingId} />

      <ParticipantAdminCard progress={results.juryProgress} onChanged={refresh} />

      <ResetVotingCard votingId={votingId} onReset={refresh} />
    </>
  )
}
