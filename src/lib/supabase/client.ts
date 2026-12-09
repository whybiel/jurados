import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export function hasSupabaseConfig(): boolean {
  return Boolean(supabaseUrl?.trim() && supabaseAnonKey?.trim())
}

export function shouldUseMocks(): boolean {
  const flag = import.meta.env.VITE_USE_MOCKS
  if (flag === 'true') return true
  if (flag === 'false') return !hasSupabaseConfig()
  return !hasSupabaseConfig()
}

let client: SupabaseClient | null = null

/** Cliente tipado de forma leve; rows são mapeados em `mappers.ts`. */
export function getSupabaseClient(): SupabaseClient {
  if (!hasSupabaseConfig()) {
    throw new Error('Supabase não configurado. Defina VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.')
  }

  if (!client) {
    client = createClient(supabaseUrl!, supabaseAnonKey!, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  }

  return client
}
