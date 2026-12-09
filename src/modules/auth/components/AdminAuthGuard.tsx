import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAdminAuth } from '../hooks/useAdminAuth'

export function AdminAuthGuard() {
  const location = useLocation()
  const { status, errorMessage } = useAdminAuth()

  if (status === 'loading') {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface text-fs13 text-muted">
        Verificando acesso…
      </div>
    )
  }

  if (status === 'unauthenticated' || status === 'forbidden') {
    return (
      <Navigate
        to="/admin/login"
        replace
        state={{ from: location.pathname, message: errorMessage }}
      />
    )
  }

  return <Outlet />
}
