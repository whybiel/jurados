import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { Button } from '../../../global/components/Button'
import { Modal } from '../../../global/components/Modal'
import { TextField } from '../../../global/components/TextField'
import { getDefaultGroupColor } from '../../voting/constants/groupColors'
import { ColorSwatchPicker } from './ColorSwatchPicker'
import { groupFormSchema, type GroupFormData } from '../schemas/groupFormSchema'

interface GroupFormModalProps {
  open: boolean
  mode: 'create' | 'edit'
  initialValues?: GroupFormData
  suggestedColor?: string
  onClose: () => void
  onSubmit: (data: GroupFormData) => void | Promise<void>
}

const MODE_COPY = {
  create: {
    title: 'Adicionar grupo',
    description: 'Cadastre quem será avaliado nesta votação.',
    submitLabel: 'Adicionar grupo',
  },
  edit: {
    title: 'Editar grupo',
    description: 'Altere o nome e a cor do grupo.',
    submitLabel: 'Salvar alterações',
  },
} as const

function createEmptyValues(color: string): GroupFormData {
  return {
    name: '',
    color,
  }
}

export function GroupFormModal({
  open,
  mode,
  initialValues,
  suggestedColor = getDefaultGroupColor(0),
  onClose,
  onSubmit,
}: GroupFormModalProps) {
  const copy = MODE_COPY[mode]
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<GroupFormData>({
    resolver: zodResolver(groupFormSchema),
    defaultValues: initialValues ?? createEmptyValues(suggestedColor),
  })

  useEffect(() => {
    if (open) {
      reset(initialValues ?? createEmptyValues(suggestedColor))
    }
  }, [open, initialValues, suggestedColor, reset])

  const handleFormSubmit = handleSubmit(async (data) => {
    await onSubmit(data)
  })

  return (
    <Modal open={open} onClose={onClose} title={copy.title} description={copy.description}>
      <form onSubmit={handleFormSubmit} noValidate className="flex flex-col gap-[20px]">
        <TextField
          label="Nome do grupo *"
          autoComplete="off"
          errorMessage={errors.name?.message}
          {...register('name')}
        />

        <Controller
          name="color"
          control={control}
          render={({ field }) => <ColorSwatchPicker value={field.value} onChange={field.onChange} />}
        />
        {errors.color ? <p className="text-fs11 text-brand-dark">{errors.color.message}</p> : null}

        <div className="flex items-center justify-end gap-3 pt-1">
          <Button type="button" variant="secondary" size="sm" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" isLoading={isSubmitting}>
            {copy.submitLabel}
          </Button>
        </div>
      </form>
    </Modal>
  )
}
