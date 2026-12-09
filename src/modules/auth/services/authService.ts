import { getSupabaseClient, shouldUseMocks } from '../../../lib/supabase'

export interface AdminSession {
  userId: string
  email: string
}

const MOCK_ADMIN: AdminSession = {
  userId: 'mock-admin',
  email: 'admin@vota.app',
}

let mockSignedIn = false
let mockAdminEmails = [{ id: 'mock-1', email: MOCK_ADMIN.email }]

export async function getSession(): Promise<AdminSession | null> {
  if (shouldUseMocks()) {
    return mockSignedIn ? MOCK_ADMIN : null
  }

  const supabase = getSupabaseClient()
  const { data, error } = await supabase.auth.getSession()
  if (error) throw error
  const user = data.session?.user
  if (!user?.email) return null
  return { userId: user.id, email: user.email.toLowerCase() }
}

export async function isEmailAllowed(email: string): Promise<boolean> {
  if (shouldUseMocks()) {
    const normalized = email.toLowerCase()
    return mockAdminEmails.some((item) => item.email === normalized)
  }

  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('is_admin_email', {
    check_email: email.toLowerCase(),
  } as never)

  if (error) throw error
  return Boolean(data)
}

function toLoginError(error: { message: string; code?: string }): Error {
  const message = error.message ?? ''
  if (message.includes('não está cadastrado') || message.includes('não está na lista')) {
    return new Error('Este e-mail não está cadastrado como administrador.')
  }
  if (message.includes('e-mail válido')) {
    return new Error('Informe um e-mail válido.')
  }
  if (error.code === 'PGRST202' || message.includes('begin_admin_login')) {
    return new Error('O login por e-mail ainda não foi habilitado no banco.')
  }
  return new Error(message || 'Não foi possível entrar.')
}

export async function signInWithAllowlist(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase()
  if (!normalized) throw new Error('Informe um e-mail.')

  if (shouldUseMocks()) {
    const allowed = await isEmailAllowed(normalized)
    if (!allowed) throw new Error('Este e-mail não está cadastrado como administrador.')
    mockSignedIn = true
    return
  }

  const supabase = getSupabaseClient()
  const { data, error } = await supabase.rpc('begin_admin_login', {
    check_email: normalized,
  })

  if (error) throw toLoginError(error)

  const password = typeof data === 'string' ? data : ''
  if (!password) throw new Error('Não foi possível entrar.')

  const { error: signInError } = await supabase.auth.signInWithPassword({
    email: normalized,
    password,
  })

  if (signInError) {
    throw new Error(signInError.message || 'Não foi possível entrar.')
  }
}

export async function ensureAdminAccess(): Promise<AdminSession> {
  const session = await getSession()
  if (!session) {
    throw new Error('Sessão não encontrada.')
  }

  const allowed = await isEmailAllowed(session.email)
  if (!allowed) {
    await signOut()
    throw new Error('Seu e-mail não está autorizado a acessar o painel.')
  }

  return session
}

export async function signOut(): Promise<void> {
  if (shouldUseMocks()) {
    mockSignedIn = false
    return
  }

  const supabase = getSupabaseClient()
  const { error } = await supabase.auth.signOut()
  if (error) throw error
}

export async function listAdminEmails(): Promise<{ id: string; email: string }[]> {
  if (shouldUseMocks()) {
    return [...mockAdminEmails]
  }

  const supabase = getSupabaseClient()
  const { data, error } = await supabase.from('admin_emails').select('id, email').order('email')
  if (error) throw error
  return data ?? []
}

export async function addAdminEmail(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase()
  if (!normalized.includes('@')) throw new Error('E-mail inválido.')

  if (shouldUseMocks()) {
    if (!mockAdminEmails.some((item) => item.email === normalized)) {
      mockAdminEmails = [...mockAdminEmails, { id: `mock-${Date.now()}`, email: normalized }]
    }
    return
  }

  const session = await ensureAdminAccess()
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('admin_emails').insert({
    email: normalized,
    invited_by: session.userId,
  })
  if (error) throw error
}

export async function removeAdminEmail(id: string): Promise<void> {
  if (shouldUseMocks()) {
    mockAdminEmails = mockAdminEmails.filter((item) => item.id !== id)
    return
  }

  await ensureAdminAccess()
  const supabase = getSupabaseClient()
  const { error } = await supabase.from('admin_emails').delete().eq('id', id)
  if (error) throw error
}

export function onAuthStateChange(callback: (session: AdminSession | null) => void): () => void {
  if (shouldUseMocks()) {
    callback(mockSignedIn ? MOCK_ADMIN : null)
    return () => undefined
  }

  const supabase = getSupabaseClient()
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const user = session?.user
    callback(user?.email ? { userId: user.id, email: user.email.toLowerCase() } : null)
  })

  return () => data.subscription.unsubscribe()
}
