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
  'relative flex min-h-[84px] w-full items-center gap-3 overflow-hidden rounded-[14px] border-2 bg-white py-3 pr-3 pl-4 text-left transition-transform'

function channel(value: number): number {
  const share = value / 255
  return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4
}

/** Texto branco em cor escura e texto escuro em cor clara, para o botão continuar legível. */
function labelOn(hex: string): string {
  const normalized = hex.replace('#', '')
  if (!/^[0-9a-fA-F]{6}$/.test(normalized)) return '#1A1A1A'
  const red = channel(Number.parseInt(normalized.slice(0, 2), 16))
  const green = channel(Number.parseInt(normalized.slice(2, 4), 16))
  const blue = channel(Number.parseInt(normalized.slice(4, 6), 16))
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue
  return luminance > 0.3 ? '#1A1A1A' : '#FFFFFF'
}

export const JuryGroupItem = memo(function JuryGroupItem({
  group,
  status,
  evaluationPath,
  onSelect,
}: JuryGroupItemProps) {
  const content = (
    <>
      <span aria-hidden="true" className="absolute inset-y-0 left-0 w-3" style={{ backgroundColor: group.color }} />
      <span
        aria-hidden="true"
        className="ml-2 size-11 shrink-0 rounded-[12px] border border-black/10"
        style={{ backgroundColor: group.color }}
      />
      <span className="w-7 shrink-0 text-fs13 font-semibold text-ink">{group.position}</span>
      <div className="flex min-w-0 flex-1 flex-col gap-[3px]">
        <p className="truncate text-fs15 font-semibold text-ink">{group.name}</p>
        <p className="truncate text-fs12 text-muted">{group.modality}</p>
      </div>
      {status === 'locked' ? (
        <span className="whitespace-pre rounded-field bg-success/10 px-3 py-2 text-fs12 font-semibold text-success">
          {'✓  Enviada'}
        </span>
      ) : (
        <span
          className="whitespace-pre rounded-field px-3 py-2.5 text-fs13 font-semibold"
          style={{ backgroundColor: group.color, color: labelOn(group.color) }}
        >
          {status === 'correct' ? 'Corrigir  →' : 'Avaliar  →'}
        </span>
      )}
    </>
  )

  return (
    <li>
      {status === 'locked' ? (
        <div className={CARD_CLASS} style={{ borderColor: group.color }}>
          {content}
        </div>
      ) : (
        <Link
          to={evaluationPath}
          onClick={() => onSelect(group.id)}
          aria-label={`Avaliar ${group.name}`}
          className={clsx(CARD_CLASS, 'hover:brightness-[0.99] active:scale-[0.99]')}
          style={{ borderColor: group.color }}
        >
          {content}
        </Link>
      )}
    </li>
  )
})
