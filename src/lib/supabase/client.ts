import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.SUPABASE_ANON_KEY as string | undefined

export function hasSupabaseConfig(): boolean {
  return Boolean(supabaseUrl?.trim() && supabaseAnonKey?.trim())
}

export function shouldUseMocks(): boolean {
  const flag = import.meta.env.USE_MOCKS
  if (flag === 'true') return true
  if (flag === 'false') return !hasSupabaseConfig()
  return !hasSupabaseConfig()
}

let client: SupabaseClient | null = null

/** Cliente tipado de forma leve; rows são mapeados em `mappers.ts`. */
export function getSupabaseClient(): SupabaseClient {
  if (!hasSupabaseConfig()) {
    throw new Error('Supabase não configurado. Defina SUPABASE_URL e SUPABASE_ANON_KEY.')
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
