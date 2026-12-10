import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { ButtonLink } from '../../../global/components/ButtonLink'
import { Card } from '../../../global/components/Card'
import { Select } from '../../../global/components/Select'
import { TextArea } from '../../../global/components/TextArea'
import { TextField } from '../../../global/components/TextField'
import { adminPaths } from '../../../routes/paths'
import { ACCESS_MODE_OPTIONS } from '../../voting/constants/scoringOptions'
import { useVotingSession } from '../../voting/context/VotingSessionContext'
import { updateVotingEventRules, updateVotingSchedule } from '../../voting/services/votingService'
import type { Voting } from '../../voting/types/voting'
import { fromDateTimeLocalValue, toDateTimeLocalValue } from '../../voting/utils/eventWindow'
import { votingEventRulesSchema, type VotingEventRulesFormData } from '../schemas/votingEventRulesSchema'
import { votingScheduleSchema, type VotingScheduleFormData } from '../schemas/votingScheduleSchema'

export function VotingInfoCard({ voting }: { voting: Voting }) {
  const navigate = useNavigate()
  const { accessMode, setAccessMode, setVotingName } = useVotingSession()
  const [saveError, setSaveError] = useState<string | null>(null)

  const rulesForm = useForm<VotingEventRulesFormData>({
    resolver: zodResolver(votingEventRulesSchema),
    defaultValues: {
      shortCode: voting.shortCode,
      bancaMinRaters: voting.bancaMinRaters,
      copilotMinRaters: voting.copilotMinRaters,
    },
  })

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<VotingScheduleFormData>({
    resolver: zodResolver(votingScheduleSchema),
    defaultValues: {
      name: voting.name,
      description: voting.description,
      startsAt: toDateTimeLocalValue(voting.startsAt),
      endsAt: toDateTimeLocalValue(voting.endsAt),
    },
  })

  const persistSchedule = async (values: VotingScheduleFormData): Promise<boolean> => {
    setSaveError(null)
    try {
      await updateVotingSchedule(voting.id, {
        name: values.name,
        description: values.description,
        startsAt: fromDateTimeLocalValue(values.startsAt),
        endsAt: fromDateTimeLocalValue(values.endsAt),
      })
      setVotingName(values.name)
      return true
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Não foi possível salvar a votação.')
      return false
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    const saved = await persistSchedule(values)
    if (saved) navigate(adminPaths.votingStep(voting.id, 'grupos'))
  })

  const saveOnBlur = async () => {
    const parsed = votingScheduleSchema.safeParse(getValues())
    if (!parsed.success) return
    await persistSchedule(parsed.data)
  }

  return (
    <Card className="flex flex-col gap-[22px] p-6">
      <h2 className="text-fs18 font-semibold text-ink">Informações da votação</h2>
      <p className="text-fs13 text-muted">Uma boa apresentação ajuda os jurados a começar.</p>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-[22px]">
        <TextField
          label="Nome da votação *"
          autoComplete="off"
          errorMessage={errors.name?.message}
          {...register('name', { onBlur: saveOnBlur })}
        />

        <TextArea
          label="Descrição"
          rows={4}
          placeholder="Conte ao jurado o que será avaliado."
          errorMessage={errors.description?.message}
          {...register('description', { onBlur: saveOnBlur })}
        />

        <div className="flex gap-4">
          <div className="min-w-0 flex-1">
            <TextField
              label="Início"
              type="datetime-local"
              errorMessage={errors.startsAt?.message}
              {...register('startsAt', { onBlur: saveOnBlur })}
            />
          </div>
          <div className="min-w-0 flex-1">
            <TextField
              label="Encerramento"
              type="datetime-local"
              errorMessage={errors.endsAt?.message}
              {...register('endsAt', { onBlur: saveOnBlur })}
            />
          </div>
        </div>
        <p className="text-fs11 text-muted">
          Fora deste período, o jurado vê o aviso de evento não iniciado ou já finalizado.
        </p>

        <Select
          label="Quem pode avaliar?"
          value={accessMode}
          options={ACCESS_MODE_OPTIONS}
          onChange={(event) => setAccessMode(event.target.value)}
          hint="O jurado informa nome e sobrenome antes de começar."
        />

        {saveError ? (
          <p role="alert" className="text-fs12 text-brand-dark">
            {saveError}
          </p>
        ) : null}

        <div className="flex items-start justify-between">
          <ButtonLink variant="secondary" to={adminPaths.votings}>
            Cancelar
          </ButtonLink>
          <Button type="submit" isLoading={isSubmitting}>
            {'Salvar e continuar  →'}
          </Button>
        </div>
      </form>

      <form
        className="flex flex-col gap-4 border-t border-line pt-4"
        onSubmit={rulesForm.handleSubmit(async (values) => {
          setSaveError(null)
          try {
            await updateVotingEventRules(voting.id, values)
          } catch (error) {
            setSaveError(error instanceof Error ? error.message : 'Não foi possível salvar o acesso.')
          }
        })}
      >
        <h3 className="text-fs16 font-semibold text-ink">Acesso curto e mínimos</h3>
        <TextField
          label="Código curto"
          autoComplete="off"
          hint="Ex.: promptathon. O endereço fica jurados.vercel.app/promptathon."
          errorMessage={rulesForm.formState.errors.shortCode?.message}
          {...rulesForm.register('shortCode')}
        />
        <div className="flex gap-4">
          <TextField
            label="Mínimo da banca"
            type="number"
            min={1}
            errorMessage={rulesForm.formState.errors.bancaMinRaters?.message}
            {...rulesForm.register('bancaMinRaters', { valueAsNumber: true })}
          />
          <TextField
            label="Mínimo do Copilot"
            type="number"
            min={1}
            errorMessage={rulesForm.formState.errors.copilotMinRaters?.message}
            {...rulesForm.register('copilotMinRaters', { valueAsNumber: true })}
          />
        </div>
        <p className="text-fs11 text-muted">
          A banca só entra na pontuação de quem avaliou todos os grupos. Abaixo do mínimo, o resultado fica provisório.
        </p>
        <Button type="submit" variant="secondary" isLoading={rulesForm.formState.isSubmitting}>
          Salvar acesso e mínimos
        </Button>
      </form>
    </Card>
  )
}
