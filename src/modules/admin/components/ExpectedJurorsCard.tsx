import { useEffect, useState } from 'react'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { TextField } from '../../../global/components/TextField'
import { EVALUATOR_PROFILES, evaluatorProfileLabel, type EvaluatorProfileId } from '../../voting/constants/evaluatorProfiles'
import { addExpectedJuror, fetchExpectedJurors, removeExpectedJuror } from '../../voting/services/votingService'

interface ExpectedPerson {
  id: string
  fullName: string
  profile: EvaluatorProfileId
}

export function ExpectedJurorsCard({ votingId }: { votingId: string }) {
  const [people, setPeople] = useState<ExpectedPerson[]>([])
  const [fullName, setFullName] = useState('')
  const [profile, setProfile] = useState<EvaluatorProfileId>('mentores')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const load = () => {
    fetchExpectedJurors(votingId)
      .then(setPeople)
      .catch((error: unknown) => {
        setErrorMessage(error instanceof Error ? error.message : 'Não foi possível carregar a lista.')
      })
  }

  useEffect(() => {
    load()
  }, [votingId])

  const addPerson = async () => {
    if (fullName.trim().split(/\s+/).length < 2) {
      setErrorMessage('Informe nome e sobrenome.')
      return
    }
    setIsSaving(true)
    setErrorMessage(null)
    try {
      await addExpectedJuror(votingId, fullName, profile)
      setFullName('')
      load()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível incluir.')
    } finally {
      setIsSaving(false)
    }
  }

  const removePerson = async (personId: string) => {
    setErrorMessage(null)
    try {
      await removeExpectedJuror(votingId, personId)
      load()
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Não foi possível remover.')
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-6">
      <h2 className="text-fs16 font-semibold text-ink">Pessoas esperadas</h2>
      <p className="text-fs12 text-muted">
        Banca e mentores escolhem o próprio nome na lista. O papel fica fixo. Inclua os mentores antes do evento.
      </p>

      <div className="flex flex-col gap-3">
        <TextField label="Nome e sobrenome" value={fullName} onChange={(event) => setFullName(event.target.value)} />
        <select
          aria-label="Papel na avaliação"
          value={profile}
          onChange={(event) => setProfile(event.target.value as EvaluatorProfileId)}
          className="rounded-field border border-line-strong bg-white px-3 py-2 text-fs13 text-ink"
        >
          {EVALUATOR_PROFILES.filter((option) => option.id !== 'gestores').map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <Button type="button" variant="secondary" isLoading={isSaving} onClick={() => void addPerson()}>
          Incluir na lista
        </Button>
      </div>

      <ul className="flex flex-col gap-3">
        {people.map((person) => (
          <li key={person.id} className="flex items-center justify-between gap-3 text-fs13">
            <span className="text-ink">
              {person.fullName}
              <span className="text-muted">{` · ${evaluatorProfileLabel(person.profile)}`}</span>
            </span>
            <button type="button" className="text-fs12 text-brand-dark" onClick={() => void removePerson(person.id)}>
              Remover
            </button>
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
