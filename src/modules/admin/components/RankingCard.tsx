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
        <p className="text-fs11 text-muted">{`consultas recebidas: ${item.consultationCount}`}</p>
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

export function RankingCard({
  ranking,
  isProvisional,
  minimumsRelaxed,
  bancaMinRaters,
  copilotMinRaters,
}: {
  ranking: GroupRanking[]
  isProvisional: boolean
  minimumsRelaxed: boolean
  bancaMinRaters: number
  copilotMinRaters: number
}) {
  const groups = useGroups()
  const colorByGroupId = Object.fromEntries(groups.map((group) => [group.id, group.color]))

  return (
    <Card className="p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-fs17 font-semibold text-ink">Classificação geral</h2>
        {isProvisional ? <span className="text-fs11 font-semibold text-brand-dark">Provisório</span> : null}
      </div>
      <p className="text-fs11 text-muted">Pontuação final de 1 a 10, com a importância de cada ponto avaliado</p>
      {minimumsRelaxed ? (
        <p className="mt-2 text-fs11 text-brand-dark">
          {`O mínimo foi reduzido: banca ${bancaMinRaters}, Uso do Microsoft Copilot ${copilotMinRaters}.`}
        </p>
      ) : null}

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
