import { useMemo } from 'react'
import { calculatePercentage } from '../../../global/utils/calculatePercentage'
import { useVotings } from '../../voting/hooks/useVotingData'
import type { VotingsOverview } from '../types/admin'

function padCount(count: number): string {
  return String(count).padStart(2, '0')
}

export function useVotingsOverview(): VotingsOverview {
  const votings = useVotings()

  return useMemo(() => {
    const featuredVoting = votings.find((voting) => voting.status === 'in_progress')
    const otherVotings = votings.filter((voting) => voting.id !== featuredVoting?.id)
    const inProgressCount = votings.filter((voting) => voting.status === 'in_progress').length
    const completionPercentage = calculatePercentage(
      featuredVoting?.completedJuryCount ?? 0,
      featuredVoting?.juryCount ?? 0,
    )

    return {
      featuredVoting,
      otherVotings,
      completionPercentage,
      stats: [
        { id: 'created', value: padCount(votings.length), label: 'Votações criadas', hint: 'Tudo em um só lugar' },
        { id: 'in-progress', value: padCount(inProgressCount), label: 'Em andamento', hint: 'Recebendo avaliações' },
        {
          id: 'jury',
          value: String(featuredVoting?.juryCount ?? 0),
          label: 'Jurados convidados',
          hint: featuredVoting ? featuredVoting.name.replace(/\s\d{4}$/, '') : '',
        },
        {
          id: 'completed',
          value: `${completionPercentage}%`,
          label: 'Avaliações concluídas',
          hint: `${featuredVoting?.completedJuryCount ?? 0} de ${featuredVoting?.juryCount ?? 0} jurados finalizaram`,
        },
      ],
    }
  }, [votings])
}
