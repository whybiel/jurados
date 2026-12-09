import { useEffect, useState, type ReactNode } from 'react'
import { Card } from '../../../global/components/Card'
import { useVoting } from '../../voting/hooks/useVotingData'
import { getEventWindowState, parseEventDate } from '../../voting/utils/eventWindow'
import { JuryLayout } from './JuryLayout'

const NOTICE_COPY = {
  not_started: {
    title: 'Evento não iniciado',
    detail: (label: string) => `Esta votação começa em ${label}.`,
  },
  finished: {
    title: 'Evento já finalizado',
    detail: (label: string) => `Esta votação encerrou em ${label}.`,
  },
} as const

export function JuryEventGate({ votingId, children }: { votingId: string; children: ReactNode }) {
  const voting = useVoting(votingId)
  const [now, setNow] = useState(() => new Date())
  const windowState = getEventWindowState(voting.startsAt, voting.endsAt, now)

  useEffect(() => {
    const nextBoundary = [parseEventDate(voting.startsAt), parseEventDate(voting.endsAt)]
      .flatMap((date) => (date && date.getTime() > now.getTime() ? [date.getTime()] : []))
      .sort((left, right) => left - right)[0]

    if (!nextBoundary) return undefined

    const timerId = window.setTimeout(() => setNow(new Date()), nextBoundary - now.getTime() + 250)
    return () => window.clearTimeout(timerId)
  }, [now, voting.endsAt, voting.startsAt])

  if (windowState.status === 'open') return children

  const copy = NOTICE_COPY[windowState.status]
  const label = windowState.status === 'not_started' ? windowState.startsAtLabel : windowState.endsAtLabel

  return (
    <JuryLayout>
      <div className="flex flex-col items-start gap-5" role="alert">
        <h1 className="text-fs32 font-bold text-ink md:text-fs34">{copy.title}</h1>
        <p className="text-fs15 text-muted">{label ? copy.detail(label) : copy.title}</p>

        <Card className="flex w-full flex-col gap-[6px] p-[17px]">
          <p className="text-fs17 font-semibold text-ink">{voting.name}</p>
          {voting.description.trim() ? (
            <p className="whitespace-pre-wrap text-fs13 text-muted">{voting.description}</p>
          ) : null}
        </Card>
      </div>
    </JuryLayout>
  )
}
