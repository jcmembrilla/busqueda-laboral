import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL
const supabaseKey = import.meta.env.PUBLIC_SUPABASE_ANON_KEY

export const supabaseConfigurado = Boolean(supabaseUrl && supabaseKey)

if (!supabaseConfigurado) {
  console.warn(
    '[supabase] Faltan PUBLIC_SUPABASE_URL y/o PUBLIC_SUPABASE_ANON_KEY. La app carga, pero las funciones que usan Supabase no van a funcionar hasta configurarlas.',
  )
}

// Se crea igual para no romper imports; si falta config, las llamadas fallan y se manejan en cada servicio.
export const supabase = createClient(supabaseUrl || 'https://placeholder.supabase.co', supabaseKey || 'placeholder')
