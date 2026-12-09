import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { shouldUseMocks } from '../../../lib/supabase'
import {
  ensureAdminAccess,
  getSession,
  onAuthStateChange,
  signInWithAllowlist,
  signOut,
  type AdminSession,
} from '../services/authService'

type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'forbidden'

interface AdminAuthContextValue {
  session: AdminSession | null
  status: AuthStatus
  errorMessage: string | null
  isMockAuth: boolean
  signIn: (email: string) => Promise<void>
  logout: () => Promise<void>
  refresh: () => Promise<void>
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AdminSession | null>(null)
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setStatus('loading')
    setErrorMessage(null)
    try {
      const current = await getSession()
      if (!current) {
        setSession(null)
        setStatus('unauthenticated')
        return
      }

      const allowed = await ensureAdminAccess()
      setSession(allowed)
      setStatus('authenticated')
    } catch (error) {
      setSession(null)
      setStatus('forbidden')
      setErrorMessage(error instanceof Error ? error.message : 'Acesso negado.')
    }
  }, [])

  useEffect(() => {
    void refresh()
    return onAuthStateChange((nextSession) => {
      if (!nextSession) {
        setSession(null)
        setStatus('unauthenticated')
        return
      }
      void refresh()
    })
  }, [refresh])

  const signIn = useCallback(
    async (email: string) => {
      setErrorMessage(null)
      await signInWithAllowlist(email)
      await refresh()
    },
    [refresh],
  )

  const logout = useCallback(async () => {
    await signOut()
    setSession(null)
    setStatus('unauthenticated')
  }, [])

  const value = useMemo<AdminAuthContextValue>(
    () => ({
      session,
      status,
      errorMessage,
      isMockAuth: shouldUseMocks(),
      signIn,
      logout,
      refresh,
    }),
    [session, status, errorMessage, signIn, logout, refresh],
  )

  return <AdminAuthContext.Provider value={value}>{children}</AdminAuthContext.Provider>
}

export function useAdminAuth(): AdminAuthContextValue {
  const context = useContext(AdminAuthContext)
  if (!context) {
    throw new Error('useAdminAuth deve ser usado dentro de AdminAuthProvider')
  }
  return context
}
