import { useState } from 'react'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { evaluatorProfileLabel } from '../../voting/constants/evaluatorProfiles'
import { useGroups } from '../../voting/hooks/useVotingData'
import {
  deleteJuryParticipant,
  mergeJuryParticipants,
  resetJuryParticipant,
  unlockJuryEvaluation,
} from '../../voting/services/votingService'
import type { JuryProgress } from '../../voting/types/voting'

export function ParticipantAdminCard({
  progress,
  onChanged,
}: {
  progress: JuryProgress[]
  onChanged: () => Promise<void>
}) {
  const groups = useGroups()
  const entered = progress.filter((person) => person.hasEntered && person.participantId)
  const [keepId, setKeepId] = useState('')
  const [dropId, setDropId] = useState('')
  const [groupByPerson, setGroupByPerson] = useState<Record<string, string>>({})
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)

  const run = async (key: string, action: () => Promise<void>) => {
    setPendingId(key)
    setErrorMessage(null)
    try {
      await action()
      await onChanged()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível concluir a ação.')
    } finally {
      setPendingId(null)
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-6">
      <h2 className="text-fs16 font-semibold text-ink">Cadastros</h2>
      <p className="text-fs12 text-muted">
        Una duplicados, apague um cadastro, redefina as respostas ou desbloqueie um grupo para correção.
      </p>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-fs12 text-ink">
          Manter
          <select className="rounded-field border border-line px-3 py-2" value={keepId} onChange={(event) => setKeepId(event.target.value)}>
            <option value="">Escolha</option>
            {entered.map((person) => (
              <option key={person.participantId} value={person.participantId}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-fs12 text-ink">
          Unir neste cadastro
          <select className="rounded-field border border-line px-3 py-2" value={dropId} onChange={(event) => setDropId(event.target.value)}>
            <option value="">Escolha o duplicado</option>
            {entered.map((person) => (
              <option key={person.participantId} value={person.participantId}>
                {person.name}
              </option>
            ))}
          </select>
        </label>
        <Button
          type="button"
          variant="secondary"
          disabled={!keepId || !dropId || keepId === dropId}
          isLoading={pendingId === 'merge'}
          onClick={() => void run('merge', () => mergeJuryParticipants(keepId, dropId))}
        >
          Unir cadastros
        </Button>
      </div>

      <ul className="flex flex-col gap-4">
        {progress.map((person) => (
          <li key={`${person.profile}-${person.participantId}-${person.name}`} className="flex flex-col gap-2 border-t border-line pt-3">
            <p className="text-fs13 font-semibold text-ink">
              {person.name}
              <span className="font-normal text-muted">{` · ${evaluatorProfileLabel(person.profile)}`}</span>
            </p>
            <p className="text-fs12 text-muted">{participationLabel(person)}</p>
            {person.hasEntered && person.participantId ? (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    isLoading={pendingId === `reset-${person.participantId}`}
                    onClick={() => void run(`reset-${person.participantId}`, () => resetJuryParticipant(person.participantId))}
                  >
                    Redefinir respostas
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    isLoading={pendingId === `delete-${person.participantId}`}
                    onClick={() => void run(`delete-${person.participantId}`, () => deleteJuryParticipant(person.participantId))}
                  >
                    Apagar cadastro
                  </Button>
                </div>
                <div className="flex items-center gap-2">
                  <select
                    aria-label={`Grupo para desbloquear de ${person.name}`}
                    className="min-w-0 flex-1 rounded-field border border-line px-3 py-2 text-fs12"
                    value={groupByPerson[person.participantId] ?? ''}
                    onChange={(event) =>
                      setGroupByPerson((current) => ({ ...current, [person.participantId]: event.target.value }))
                    }
                  >
                    <option value="">Grupo para desbloquear</option>
                    {groups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.name}
                      </option>
                    ))}
                  </select>
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    disabled={!groupByPerson[person.participantId]}
                    isLoading={pendingId === `unlock-${person.participantId}`}
                    onClick={() =>
                      void run(`unlock-${person.participantId}`, () =>
                        unlockJuryEvaluation(person.participantId, groupByPerson[person.participantId] ?? ''),
                      )
                    }
                  >
                    Desbloquear
                  </Button>
                </div>
              </div>
            ) : null}
          </li>
        ))}
      </ul>

      {errorMessage ? (
        <p role="alert" className="text-fs12 text-brand-dark">
          {errorMessage}
        </p>
      ) : null}
    </Card>
  )
}

function participationLabel(person: JuryProgress): string {
  if (!person.hasEntered) return 'Ainda não entrou'
  if (person.profile === 'gestores') {
    const project = person.projectName ? ` · ${person.projectName}` : ''
    return `${person.isCompleted ? 'Concluiu' : 'Em avaliação'}${project}`
  }
  return `avaliou ${person.evaluatedGroupCount} de ${person.activeGroupCount} grupos`
}
