import { createClient } from '@supabase/supabase-js'

// Los valores vienen de .env.local (en la computadora) o de las variables
// de entorno de Vercel (en la versión publicada).
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
export const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY

export const configuracionCompleta = Boolean(SUPABASE_URL && SUPABASE_KEY)

if (!configuracionCompleta) {
  console.error(
    'Falta VITE_SUPABASE_URL o VITE_SUPABASE_ANON_KEY. Copien .env.example como .env.local y llénenlo.',
  )
}

// Cliente único de Supabase para toda la app.
export const supabase = configuracionCompleta
  ? createClient(SUPABASE_URL, SUPABASE_KEY)
  : null
