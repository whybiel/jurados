import clsx from 'clsx'
import { Card } from '../../../global/components/Card'
import { evaluatorProfileLabel } from '../../voting/constants/evaluatorProfiles'
import type { VotingResults } from '../../voting/types/voting'

export function JuryParticipationCard({ results }: { results: VotingResults }) {
  return (
    <Card className="flex flex-col gap-[18px] p-6">
      <h2 className="text-fs16 font-semibold text-ink">Participação</h2>
      <p className="text-fs12 text-muted">
        {results.finishedJuryCount} finalizaram · {results.totalJuryCount - results.finishedJuryCount} em aberto
      </p>

      <ul className="flex flex-col gap-3">
        {results.juryProgress.map((person) => (
          <li key={`${person.profile}-${person.participantId}-${person.name}`} className="flex flex-col gap-1">
            <div className="flex items-center justify-between gap-3 text-fs12">
              <span className="text-ink">{person.name}</span>
              <span className={clsx('text-fs10', person.isCompleted ? 'text-success' : 'text-brand-dark')}>
                {statusLabel(person)}
              </span>
            </div>
            <p className="text-fs11 text-muted">{evaluatorProfileLabel(person.profile)}</p>
          </li>
        ))}
      </ul>

      <div className="flex flex-col gap-[6px] border-t border-line pt-[9px]">
        <p className="text-fs12 font-semibold text-ink">
          {results.isProvisional ? 'Resultado provisório' : 'Resultado final'}
        </p>
        <p className="text-fs11 text-muted">{results.closingNotice}</p>
      </div>
    </Card>
  )
}

function statusLabel(person: VotingResults['juryProgress'][number]): string {
  if (!person.hasEntered) return 'Ainda não entrou'
  if (person.profile === 'gestores') return person.isCompleted ? 'Concluiu' : 'Em avaliação'
  return `avaliou ${person.evaluatedGroupCount} de ${person.activeGroupCount} grupos`
}
