import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate, useParams } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { StatusChip } from '../../../global/components/StatusChip'
import { FEATURED_VOTING_ID } from '../../../global/constants/appConstants'
import { juryPaths } from '../../../routes/paths'
import { useCriteria, useGroups, useVoting } from '../../voting/hooks/useVotingData'
import { JuryLayout } from '../components/JuryLayout'
import { JuryTextField } from '../components/JuryTextField'
import { useJury } from '../context/JuryContext'
import { identificationSchema } from '../schemas/identificationSchema'
import type { JuryParticipant } from '../types/jury'

const IDENTIFICATION_FORM_ID = 'jury-identification-form'

export default function JuryIdentificationPage() {
  const navigate = useNavigate()
  const { votingSlug = FEATURED_VOTING_ID } = useParams()
  const voting = useVoting(votingSlug)
  const groups = useGroups()
  const criteria = useCriteria()
  const { participant, updateParticipant } = useJury()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<JuryParticipant>({
    resolver: zodResolver(identificationSchema),
    defaultValues: participant,
  })

  const handleSubmitIdentification = handleSubmit(async (formData) => {
    setSubmitError(null)
    try {
      await updateParticipant(formData)
      navigate(juryPaths.guide(votingSlug))
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Não foi possível continuar.')
    }
  })

  return (
    <JuryLayout
      footer={
        <Button type="submit" form={IDENTIFICATION_FORM_ID} fullWidth isLoading={isSubmitting}>
          {'Começar a avaliar  →'}
        </Button>
      }
    >
      <div className="flex flex-col items-start gap-5">
        <StatusChip label="Votação aberta" />

        <h1 className="whitespace-pre-line text-fs32 font-bold text-ink md:text-fs34">
          {'Seu olhar faz\na diferença.'}
        </h1>
        <p className="whitespace-pre-wrap text-fs15 text-muted">
          {voting.description.trim() || 'Você foi convidado a reconhecer os talentos desta edição.'}
        </p>

        <Card className="flex w-full flex-col gap-[6px] p-[17px]">
          <p className="text-fs17 font-semibold text-ink">{voting.name}</p>
          <p className="whitespace-pre text-fs11 text-muted">
            {`${groups.length} grupos  ·  ${criteria.length} critérios  ·  Notas de 1 a 10`}
          </p>
        </Card>

        <form
          id={IDENTIFICATION_FORM_ID}
          onSubmit={handleSubmitIdentification}
          noValidate
          className="flex w-full flex-col gap-4"
        >
          <JuryTextField
            label="Nome e sobrenome *"
            placeholder="Nome e sobrenome"
            autoComplete="name"
            errorMessage={errors.name?.message}
            {...register('name')}
          />
        </form>

        {submitError ? (
          <p role="alert" className="text-fs12 text-brand-dark">
            {submitError}
          </p>
        ) : null}

        <p className="whitespace-pre-line text-fs11 text-muted">
          {'Basta informar como você se apresenta.\nSem e-mail. Sem senha. Sem complicação.'}
        </p>
      </div>
    </JuryLayout>
  )
}
