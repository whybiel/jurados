import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Button } from '../../../global/components/Button'
import { Card } from '../../../global/components/Card'
import { TextField } from '../../../global/components/TextField'
import { addAdminEmail, listAdminEmails, removeAdminEmail } from '../services/authService'
import { adminEmailSchema, type AdminEmailFormData } from '../schemas/adminEmailSchema'

export function AdminEmailsCard() {
  const [emails, setEmails] = useState<{ id: string; email: string }[]>([])
  const [loading, setLoading] = useState(true)
  const [actionError, setActionError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminEmailFormData>({
    resolver: zodResolver(adminEmailSchema),
    defaultValues: { email: '' },
  })

  const refresh = useCallback(async () => {
    setLoading(true)
    setActionError(null)
    try {
      setEmails(await listAdminEmails())
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Falha ao carregar e-mails.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void refresh()
  }, [refresh])

  const onAdd = handleSubmit(async ({ email }) => {
    setActionError(null)
    try {
      await addAdminEmail(email)
      reset({ email: '' })
      await refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível adicionar.')
    }
  })

  const onRemove = async (id: string) => {
    setActionError(null)
    try {
      await removeAdminEmail(id)
      await refresh()
    } catch (error) {
      setActionError(error instanceof Error ? error.message : 'Não foi possível remover.')
    }
  }

  return (
    <Card className="flex flex-col gap-4 p-6">
      <div>
        <h2 className="text-fs18 font-semibold text-ink">Administradores autorizados</h2>
        <p className="mt-1 text-fs12 text-muted">
          Apenas e-mails desta lista podem entrar no painel.
        </p>
      </div>

      <form onSubmit={onAdd} noValidate className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <TextField
            label="Novo e-mail"
            type="email"
            placeholder="admin@empresa.com"
            errorMessage={errors.email?.message}
            {...register('email')}
          />
        </div>
        <Button type="submit" isLoading={isSubmitting}>
          Adicionar
        </Button>
      </form>

      {actionError ? (
        <p role="alert" className="text-fs12 text-brand-dark">
          {actionError}
        </p>
      ) : null}

      <ul className="flex flex-col gap-2">
        {loading ? (
          <li className="text-fs12 text-muted">Carregando…</li>
        ) : emails.length === 0 ? (
          <li className="text-fs12 text-muted">Nenhum e-mail cadastrado.</li>
        ) : (
          emails.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-control border border-line px-3 py-2"
            >
              <span className="truncate text-fs13 text-ink">{item.email}</span>
              <button
                type="button"
                onClick={() => void onRemove(item.id)}
                className="shrink-0 text-fs11 font-medium text-muted transition-colors hover:text-brand-dark"
              >
                Remover
              </button>
            </li>
          ))
        )}
      </ul>
    </Card>
  )
}
