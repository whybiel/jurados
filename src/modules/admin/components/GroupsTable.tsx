import { memo, useMemo, useState } from 'react'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import type { Group } from '../../voting/types/voting'

const TABLE_GRID_CLASS = 'grid grid-cols-[70px_minmax(0,420px)_160px_88px_100px_64px] gap-4'

interface GroupRowProps {
  group: Group
  onEdit: (group: Group) => void
}

const GroupRow = memo(function GroupRow({ group, onEdit }: GroupRowProps) {
  return (
    <li className={`${TABLE_GRID_CLASS} h-[72px] items-center border-b border-line transition-colors hover:bg-surface/80`}>
      <span className="text-fs13 font-medium text-muted">{group.position}</span>
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="size-3 shrink-0 rounded-full"
          style={{ backgroundColor: group.color }}
        />
        <div className="flex min-w-0 flex-col gap-[2px]">
          <p className="text-fs14 font-semibold text-ink">{group.name}</p>
          <p className="text-fs11 text-muted">{group.tagline}</p>
        </div>
      </div>
      <span className="text-fs12 text-ink">{group.modality}</span>
      <span className="text-fs11 font-medium text-muted">{group.color}</span>
      <span className="whitespace-pre text-fs11 font-medium text-success">
        {group.isActive ? '●  Ativo' : '●  Inativo'}
      </span>
      <Button variant="secondary" size="sm" onClick={() => onEdit(group)}>
        Editar
      </Button>
    </li>
  )
})

interface GroupsTableProps {
  groups: Group[]
  onEditGroup: (group: Group) => void
}

export function GroupsTable({ groups, onEditGroup }: GroupsTableProps) {
  const [searchTerm, setSearchTerm] = useState('')

  const visibleGroups = useMemo(() => {
    const normalizedTerm = searchTerm.trim().toLocaleLowerCase('pt-BR')
    return groups.filter((group) => group.name.toLocaleLowerCase('pt-BR').includes(normalizedTerm))
  }, [groups, searchTerm])

  return (
    <Card className="p-6">
      <div className="flex items-start gap-3 pb-5">
        <input
          type="search"
          value={searchTerm}
          onChange={(event) => setSearchTerm(event.target.value)}
          placeholder="Buscar por nome do grupo"
          aria-label="Buscar por nome do grupo"
          className="w-[350px] rounded-field border border-line-strong bg-white px-[14px] py-[11.5px] text-fs12 text-ink outline-none transition-colors placeholder:text-muted hover:border-muted focus:border-brand"
        />
        <p className="text-fs12 text-muted">{groups.length} grupos cadastrados</p>
      </div>

      <div className={`${TABLE_GRID_CLASS} h-[39px] border-b border-line pt-3 text-fs10 font-semibold text-muted`}>
        <span>ORDEM</span>
        <span>GRUPO / PARTICIPANTE</span>
        <span>MODALIDADE</span>
        <span>COR</span>
        <span>STATUS</span>
        <span />
      </div>

      <ul>
        {visibleGroups.map((group) => (
          <GroupRow key={group.id} group={group} onEdit={onEditGroup} />
        ))}
      </ul>
    </Card>
  )
}
