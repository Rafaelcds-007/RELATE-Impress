import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env. VITE_SUPABASE_URL|| 'https://placeholder.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'placeholder-key'

// Cria o cliente apenas se as variáveis estiverem definidas, senão cria um cliente dummy
export const supabase = supabaseUrl && supabaseUrl !== 'https://placeholder.supabase.co' 
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null

