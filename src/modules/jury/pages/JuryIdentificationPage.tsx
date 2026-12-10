import { useEffect, useState } from 'react'
import { useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { StatusChip } from '../../../global/components/StatusChip'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { EVALUATOR_PROFILES, evaluatorProfileLabel, isEvaluatorProfileId } from '../../voting/constants/evaluatorProfiles'
import type { EvaluatorProfileId } from '../../voting/constants/evaluatorProfiles'
import { useCriteria, useGroups, useVoting } from '../../voting/hooks/useVotingData'
import { JuryLayout } from '../components/JuryLayout'
import { JuryTextField } from '../components/JuryTextField'
import { useJury } from '../context/JuryContext'
import { identificationSchema } from '../schemas/identificationSchema'
import { fetchJuryDirectory, type JuryDirectoryPerson } from '../services/juryService'

interface PendingIdentity {
  name: string
  profile: EvaluatorProfileId
  projectName: string
}

export default function JuryIdentificationPage() {
  const navigate = useNavigate()
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const voting = useVoting(votingSlug)
  const groups = useGroups()
  const criteria = useCriteria()
  const { updateParticipant } = useJury()
  const [directory, setDirectory] = useState<{ expected: JuryDirectoryPerson[]; entered: JuryDirectoryPerson[] }>({
    expected: [],
    entered: [],
  })
  const [pending, setPending] = useState<PendingIdentity | null>(null)
  const [name, setName] = useState('')
  const [projectName, setProjectName] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const roleParam = searchParams.get('papel') ?? ''
  const profile: EvaluatorProfileId | null = isEvaluatorProfileId(roleParam) ? roleParam : null

  useEffect(() => {
    let active = true
    fetchJuryDirectory(votingSlug)
      .then((nextDirectory) => {
        if (active) setDirectory(nextDirectory)
      })
      .catch((error: unknown) => {
        if (active) setSubmitError(error instanceof Error ? error.message : 'Não foi possível carregar os nomes.')
      })
    return () => {
      active = false
    }
  }, [votingSlug])

  const chooseRole = (nextProfile: EvaluatorProfileId) => {
    setPending(null)
    setSubmitError(null)
    setSearchParams({ papel: nextProfile })
  }

  const confirmIdentity = async () => {
    if (!pending) return
    const parsed = identificationSchema.safeParse(pending)
    if (!parsed.success) {
      setSubmitError(parsed.error.issues[0]?.message ?? 'Confira os dados.')
      return
    }
    setIsSubmitting(true)
    setSubmitError(null)
    try {
      await updateParticipant(parsed.data)
      navigate(parsed.data.profile === 'gestores' ? juryPaths.doubts(votingSlug) : juryPaths.guide(votingSlug))
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Não foi possível continuar.')
      setIsSubmitting(false)
    }
  }

  const roster = directory.expected.filter((person) => person.profile === profile)
  const enteredManagers = directory.entered.filter((person) => person.profile === 'gestores')

  return (
    <JuryLayout
      footer={
        pending ? (
          <div className="flex flex-col gap-3">
            <Button fullWidth isLoading={isSubmitting} onClick={() => void confirmIdentity()}>
              {'Continuar  →'}
            </Button>
            <button
              type="button"
              className="py-2 text-fs12 font-medium text-muted"
              onClick={() => setPending(null)}
            >
              Não é você? Voltar
            </button>
          </div>
        ) : null
      }
    >
      <div className="flex flex-col items-start gap-5">
        <StatusChip label="Votação aberta" />
        <h1 className="whitespace-pre-line text-fs32 font-bold text-ink md:text-fs34">
          {'Seu olhar faz\na diferença.'}
        </h1>
        <p className="text-fs15 text-muted">
          {voting.description.trim() || 'Escolha seu papel na avaliação e comece.'}
        </p>

        <Card className="flex w-full flex-col gap-[6px] p-[17px]">
          <p className="text-fs17 font-semibold text-ink">{voting.name}</p>
          <p className="text-fs11 text-muted">
            {`${groups.length} grupos  ·  Notas de 1 a 10`}
          </p>
        </Card>

        {pending ? (
          <Card className="flex w-full flex-col gap-2 p-5">
            <p className="text-fs12 text-muted">Você está avaliando como</p>
            <p className="text-fs18 font-semibold text-ink">
              {`${pending.name} (${evaluatorProfileLabel(pending.profile)})`}
            </p>
            {pending.profile === 'gestores' && pending.projectName ? (
              <p className="text-fs12 text-muted">{`Projeto: ${pending.projectName}`}</p>
            ) : null}
          </Card>
        ) : null}

        {!pending && !profile ? (
          <div className="flex w-full flex-col gap-3">
            <p className="text-fs14 font-semibold text-ink">Qual é o seu papel na avaliação?</p>
            {EVALUATOR_PROFILES.map((option) => (
              <button
                key={option.id}
                type="button"
                onClick={() => chooseRole(option.id)}
                className="rounded-card border border-line bg-white px-4 py-4 text-left text-fs16 font-semibold text-ink hover:border-brand"
              >
                {option.label}
              </button>
            ))}
          </div>
        ) : null}

        {!pending && (profile === 'banca' || profile === 'mentores') ? (
          <div className="flex w-full flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-fs14 font-semibold text-ink">{`Selecione seu nome · ${evaluatorProfileLabel(profile)}`}</p>
              <button type="button" className="text-fs12 text-muted" onClick={() => chooseRoleClear(setSearchParams)}>
                Trocar papel
              </button>
            </div>
            {submitError ? null : roster.length === 0 ? (
              <p className="text-fs13 text-muted">O admin ainda não cadastrou os nomes deste papel.</p>
            ) : (
              roster.map((person) => (
                <button
                  key={person.id}
                  type="button"
                  onClick={() => setPending({ name: person.fullName, profile, projectName: '' })}
                  className="rounded-card border border-line bg-white px-4 py-4 text-left text-fs16 font-semibold text-ink hover:border-brand"
                >
                  {person.fullName}
                </button>
              ))
            )}
          </div>
        ) : null}

        {!pending && profile === 'gestores' ? (
          <form
            className="flex w-full flex-col gap-4"
            onSubmit={(event) => {
              event.preventDefault()
              const parsed = identificationSchema.safeParse({ name, profile: 'gestores', projectName })
              if (!parsed.success) {
                setSubmitError(parsed.error.issues[0]?.message ?? 'Confira os dados.')
                return
              }
              setSubmitError(null)
              setPending({ name: parsed.data.name, profile: 'gestores', projectName: parsed.data.projectName })
            }}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-fs14 font-semibold text-ink">Banca de Dúvidas</p>
              <button type="button" className="text-fs12 text-muted" onClick={() => chooseRoleClear(setSearchParams)}>
                Trocar papel
              </button>
            </div>
            <JuryTextField label="Nome e sobrenome *" value={name} onChange={(event) => setName(event.target.value)} />
            <JuryTextField
              label="Projeto pelo qual sou responsável *"
              value={projectName}
              onChange={(event) => setProjectName(event.target.value)}
            />
            <Button type="submit" fullWidth>
              Sou eu, continuar
            </Button>
            {enteredManagers.length > 0 ? (
              <div className="flex flex-col gap-2">
                <p className="text-fs12 font-semibold text-ink">Quem já entrou</p>
                {enteredManagers.map((person) => (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() =>
                      setPending({
                        name: person.fullName,
                        profile: 'gestores',
                        projectName: person.projectName,
                      })
                    }
                    className="rounded-control border border-line bg-white px-4 py-3 text-left text-fs14 text-ink hover:border-brand"
                  >
                    {`Sou eu: ${person.fullName}`}
                  </button>
                ))}
              </div>
            ) : null}
          </form>
        ) : null}

        {submitError ? (
          <p role="alert" className="text-fs12 text-brand-dark">
            {submitError}
          </p>
        ) : null}

        <p className="text-fs11 text-muted">
          {`Pontos desta votação: ${criteria.length}. Sem e-mail e sem senha.`}
        </p>
      </div>
    </JuryLayout>
  )
}

function chooseRoleClear(setSearchParams: (next: URLSearchParams) => void) {
  setSearchParams(new URLSearchParams())
}
