import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { Modal } from '../../../global/components/Modal'
import { TextField } from '../../../global/components/TextField'
import { invalidateCachedPromises } from '../../../global/utils/cachedPromise'
import { adminPaths } from '../../../routes/paths'
import { createVoting } from '../../voting/services/votingService'
import { createVotingSchema, type CreateVotingFormData } from '../schemas/createVotingSchema'

interface CreateVotingModalProps {
  open: boolean
  onClose: () => void
}

export function CreateVotingModal({ open, onClose }: CreateVotingModalProps) {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateVotingFormData>({
    resolver: zodResolver(createVotingSchema),
    defaultValues: { name: '' },
  })

  useEffect(() => {
    if (open) {
      reset({ name: '' })
      setSubmitError(null)
    }
  }, [open, reset])

  const handleCreateVoting = handleSubmit(async ({ name }) => {
    setSubmitError(null)
    try {
      const voting = await createVoting(name)
      invalidateCachedPromises()
      onClose()
      navigate(adminPaths.votingStep(voting.id, 'configurar'))
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Não foi possível criar a votação.')
    }
  })

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Uma nova decisão começa aqui."
      description="Dê um nome à sua votação e personalize as próximas etapas."
    >
      <form onSubmit={handleCreateVoting} noValidate className="flex flex-col gap-5">
        <TextField
          label="Nome da votação *"
          placeholder="Ex.: Festival de Talentos 2026"
          autoComplete="off"
          errorMessage={errors.name?.message}
          {...register('name')}
        />

        {submitError ? (
          <p role="alert" className="text-fs12 text-brand-dark">
            {submitError}
          </p>
        ) : null}

        <Button type="submit" fullWidth isLoading={isSubmitting}>
          {'Criar votação  →'}
        </Button>

        <button
          type="button"
          onClick={onClose}
          className="py-2 text-center text-fs12 font-medium text-muted transition-colors hover:text-ink"
        >
          Cancelar
        </button>
      </form>
    </Modal>
  )
}
