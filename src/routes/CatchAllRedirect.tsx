import { Navigate, useLocation } from 'react-router-dom'

/** Aceita maiúsculas e barra final e manda para o mesmo endereço em minúsculas. */
export function CatchAllRedirect() {
  const location = useLocation()
  const trimmed = location.pathname.replace(/\/+$/, '') || '/'
  const lower = trimmed.toLocaleLowerCase('pt-BR')
  if (lower !== location.pathname) {
    return <Navigate to={`${lower}${location.search}${location.hash}`} replace />
  }
  return <Navigate to="/" replace />
}
