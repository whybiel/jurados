import clsx from 'clsx'
import { Card } from '../../../global/components/Card'
import { formatScore } from '../../../global/utils/formatScore'
import { useGroups } from '../../voting/hooks/useVotingData'
import type { GroupRanking } from '../../voting/types/voting'

/** No protótipo, cada ponto da média equivale a 7,75% da largura da barra. */
const BAR_PERCENTAGE_PER_POINT = 7.75

function RankingRow({
  item,
  isLeader,
  color,
}: {
  item: GroupRanking
  isLeader: boolean
  color: string
}) {
  return (
    <li
      className={clsx(
        'flex items-center gap-4 border-b border-line py-[16.5px]',
        isLeader && 'rounded-control px-3',
      )}
      style={isLeader ? { backgroundColor: `${color}14` } : undefined}
    >
      <span className="text-fs12 text-muted">{item.position}</span>
      <span className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: color }} aria-hidden="true" />
      <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
        <p className="text-fs13 font-medium text-ink">{item.name}</p>
        <div className="h-1 w-full rounded-pill bg-track">
          <div
            className="h-full rounded-pill"
            style={{ width: `${item.averageScore * BAR_PERCENTAGE_PER_POINT}%`, backgroundColor: color }}
          />
        </div>
      </div>
      <span className="text-fs17 font-semibold text-ink">{formatScore(item.averageScore)}</span>
    </li>
  )
}

export function RankingCard({ ranking }: { ranking: GroupRanking[] }) {
  const groups = useGroups()
  const colorByGroupId = Object.fromEntries(groups.map((group) => [group.id, group.color]))

  return (
    <Card className="p-6">
      <h2 className="text-fs17 font-semibold text-ink">Classificação geral</h2>
      <p className="text-fs11 text-muted">Nota final com o peso de todos os perfis · escala de 1 a 10</p>

      <ol>
        {ranking.map((item, index) => (
          <RankingRow
            key={item.groupId}
            item={item}
            isLeader={index === 0}
            color={colorByGroupId[item.groupId] ?? '#FF0078'}
          />
        ))}
      </ol>
    </Card>
  )
}
