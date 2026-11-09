import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL as string)?.trim() || ''
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string)?.trim() || ''

// Cukup pastikan ada isinya dan URL valid Supabase
export const isSupabaseConfigured = Boolean(
  supabaseUrl.length > 10 &&
    supabaseAnonKey.length > 10 &&
    !supabaseUrl.includes('your-project')
)

export const supabase = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder',
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  }
)
