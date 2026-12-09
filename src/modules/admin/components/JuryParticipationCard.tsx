import clsx from 'clsx'
import { Card } from '../../../global/components/Card'
import { calculatePercentage } from '../../../global/utils/calculatePercentage'
import type { VotingResults } from '../../voting/types/voting'

export function JuryParticipationCard({ results }: { results: VotingResults }) {
  const participationPercentage = calculatePercentage(results.finishedJuryCount, results.totalJuryCount)
  const inProgressCount = results.totalJuryCount - results.finishedJuryCount

  return (
    <Card className="flex flex-col gap-[18px] p-6">
      <h2 className="text-fs16 font-semibold text-ink">Participação dos jurados</h2>
      <p className="text-fs38 font-semibold text-ink">{participationPercentage}%</p>
      <p className="text-fs12 text-muted">
        {results.finishedJuryCount} finalizaram · {inProgressCount} em avaliação
      </p>

      <ul className="flex flex-col gap-[18px]">
        {results.juryProgress.map(({ name, isCompleted }) => (
          <li key={name} className="flex items-center justify-between text-fs12">
            <span className="text-ink">{name}</span>
            <span className={clsx('text-fs10', isCompleted ? 'text-success' : 'text-brand-dark')}>
              {isCompleted ? 'Concluída' : 'Em avaliação'}
            </span>
          </li>
        ))}
      </ul>

      <p className="text-fs11 text-muted">+ {results.hiddenJuryCount} outros jurados</p>

      <div className="flex flex-col gap-[6px] border-t border-line pt-[9px]">
        <p className="text-fs12 font-semibold text-ink">A votação continua aberta</p>
        <p className="text-fs11 text-muted">{results.closingNotice}</p>
      </div>
    </Card>
  )
}
