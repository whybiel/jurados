import clsx from 'clsx'
import { memo } from 'react'
import { Link } from 'react-router-dom'
import type { Group } from '../../voting/types/voting'

interface JuryGroupItemProps {
  group: Group
  status: 'open' | 'locked' | 'correct'
  evaluationPath: string
  onSelect: (groupId: string) => void
}

const CARD_CLASS =
  'flex min-h-[70px] w-full items-center gap-3 rounded-[14px] border border-line bg-white px-[14px] py-3 text-left transition-colors'

export const JuryGroupItem = memo(function JuryGroupItem({
  group,
  status,
  evaluationPath,
  onSelect,
}: JuryGroupItemProps) {
  const content = (
    <>
      <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ backgroundColor: group.color }} />
      <span className="text-fs12 text-muted">{group.position}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <p className="text-fs13 font-semibold text-ink">{group.name}</p>
        <p className="text-fs11 text-muted">{group.modality}</p>
      </div>
      {status === 'locked' ? (
        <span className="whitespace-pre text-fs11 font-medium text-success">{'✓  Enviada'}</span>
      ) : (
        <span
          className="whitespace-pre rounded-field px-2 py-2 text-fs11 font-semibold"
          style={{ backgroundColor: `${group.color}1A`, color: group.color }}
        >
          {status === 'correct' ? 'Corrigir  →' : 'Avaliar  →'}
        </span>
      )}
    </>
  )

  return (
    <li>
      {status === 'locked' ? (
        <div className={CARD_CLASS}>{content}</div>
      ) : (
        <Link
          to={evaluationPath}
          onClick={() => onSelect(group.id)}
          aria-label={`Avaliar ${group.name}`}
          className={clsx(CARD_CLASS, 'hover:border-line-strong hover:bg-surface/60')}
        >
          {content}
        </Link>
      )}
    </li>
  )
})
