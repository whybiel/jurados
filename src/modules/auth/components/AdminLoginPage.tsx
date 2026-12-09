import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button } from '../../../global/components/Button'
import { Logo } from '../../../global/components/Logo'
import { TextField } from '../../../global/components/TextField'
import { adminPaths } from '../../../routes/paths'
import { useAdminAuth } from '../hooks/useAdminAuth'
import { adminLoginSchema, type AdminLoginFormData } from '../schemas/adminLoginSchema'

export default function AdminLoginPage() {
  const navigate = useNavigate()
  const { status, errorMessage, isMockAuth, signIn, refresh } = useAdminAuth()
  const [submitError, setSubmitError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<AdminLoginFormData>({
    resolver: zodResolver(adminLoginSchema),
    defaultValues: { email: '' },
  })

  useEffect(() => {
    void refresh()
  }, [refresh])

  if (status === 'authenticated') {
    return <Navigate to={adminPaths.votings} replace />
  }

  const onSubmit = handleSubmit(async ({ email }) => {
    setSubmitError(null)
    try {
      await signIn(email)
      navigate(adminPaths.votings, { replace: true })
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : 'Não foi possível entrar.')
    }
  })

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4">
      <div className="flex w-full max-w-[420px] flex-col gap-6 rounded-card bg-white p-8 shadow-sm">
        <Logo size="lg" />
        <div className="flex flex-col gap-2">
          <h1 className="text-fs24 font-semibold text-ink">Acesso administrativo</h1>
          <p className="text-fs13 text-muted">
            {isMockAuth
              ? 'Modo mock ativo. Use um e-mail da lista simulada para entrar.'
              : 'Informe um e-mail cadastrado como administrador para entrar.'}
          </p>
        </div>

        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <TextField
            label="E-mail *"
            type="email"
            autoComplete="email"
            placeholder="voce@empresa.com"
            errorMessage={errors.email?.message}
            {...register('email')}
          />

          {(submitError || errorMessage) && status !== 'loading' ? (
            <p role="alert" className="text-fs12 text-brand-dark">
              {submitError ?? errorMessage}
            </p>
          ) : null}

          <Button type="submit" fullWidth isLoading={isSubmitting || status === 'loading'}>
            Entrar
          </Button>
        </form>
      </div>
    </div>
  )
}
