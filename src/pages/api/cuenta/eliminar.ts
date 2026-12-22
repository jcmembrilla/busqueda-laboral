import type { APIRoute } from 'astro'
import { createClient } from '@supabase/supabase-js'

export const prerender = false

export const POST: APIRoute = async ({ request }) => {
  const supabaseUrl = import.meta.env.PUBLIC_SUPABASE_URL
  const serviceRoleKey = import.meta.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !serviceRoleKey) {
    return new Response(JSON.stringify({ ok: false, message: 'El borrado de cuenta no está configurado en el servidor.' }), {
      status: 503,
      headers: { 'content-type': 'application/json' },
    })
  }

  const authHeader = request.headers.get('authorization') || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
  if (!token) {
    return new Response(JSON.stringify({ ok: false, message: 'Sesión inválida.' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    })
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data: userData, error: userError } = await admin.auth.getUser(token)
  const user = userData?.user
  if (userError || !user) {
    return new Response(JSON.stringify({ ok: false, message: 'Sesión inválida o vencida.' }), {
      status: 401,
      headers: { 'content-type': 'application/json' },
    })
  }

  // Borrar foto del CV (si existe) y fila de curriculum.
  const { data: cv } = await admin
    .from('curriculums')
    .select('foto')
    .eq('user_id', user.id)
    .maybeSingle()

  if (cv?.foto && typeof cv.foto === 'string') {
    const url = cv.foto
    const marker = '/fotos/'
    const idx = url.indexOf(marker)
    if (idx !== -1) {
      const path = url.slice(idx + marker.length).split('?')[0]
      if (path) await admin.storage.from('fotos').remove([path])
    }
  }

  await admin.from('curriculums').delete().eq('user_id', user.id)

  const { error: deleteError } = await admin.auth.admin.deleteUser(user.id)
  if (deleteError) {
    return new Response(JSON.stringify({ ok: false, message: 'No se pudo eliminar la cuenta. Intentá de nuevo.' }), {
      status: 500,
      headers: { 'content-type': 'application/json' },
    })
  }

  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: { 'content-type': 'application/json' },
  })
}
