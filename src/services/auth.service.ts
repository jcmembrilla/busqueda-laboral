import { supabase } from '../utils/supabase'
import { traducirError } from './error.service'
import { formatAuthErrorForUi, logAuthDebug, logAuthError } from '../utils/auth-debug'

export function obtenerUrlSitio(): string {
  return import.meta.env.PUBLIC_SITE_URL ?? window.location.origin
}

export function validarEmail(email: string): string | null {
  const normalizado = normalizarEmail(email)
  if (!normalizado) return 'Ingresá tu correo electrónico.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(normalizado)) {
    return 'Ingresá un correo electrónico válido.'
  }
  return null
}

export function sanitizarRedirectInterno(next: string | null | undefined): string {
  if (!next) return '/mi-cv'
  const valor = next.trim()
  if (!valor.startsWith('/') || valor.startsWith('//') || valor.includes('\\')) {
    return '/mi-cv'
  }
  try {
    const url = new URL(valor, obtenerUrlSitio())
    if (url.origin !== new URL(obtenerUrlSitio()).origin) return '/mi-cv'
    return `${url.pathname}${url.search}${url.hash}` || '/mi-cv'
  } catch {
    return '/mi-cv'
  }
}

export type SesionActiva = {
  id: string
  email: string
  emailConfirmado: boolean
}

export async function obtenerSesionActiva(): Promise<SesionActiva | null> {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error && error.status !== 401) throw error
  const sesion = user
    ? {
        id: user.id,
        email: user.email ?? '',
        emailConfirmado: !!user.email_confirmed_at || !!user.confirmed_at,
      }
    : null
  marcarSesionActivaHint(!!sesion)
  return sesion
}

export async function iniciarSesionOAuth(
  provider: 'google' | 'facebook' | 'azure',
  next = '/mi-cv',
): Promise<{ success: boolean; message: string }> {
  const siteUrl = obtenerUrlSitio()
  const redirectTo = new URL('/auth/confirm', siteUrl)
  redirectTo.searchParams.set('next', sanitizarRedirectInterno(next))
  logAuthDebug('oauth:start', { provider, siteUrl, redirectTo: redirectTo.toString(), next })
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: redirectTo.toString() },
  })

  if (error) {
    logAuthError('oauth:error', error, { provider, redirectTo: redirectTo.toString() })
    return { success: false, message: formatAuthErrorForUi(error, traducirError(error)) }
  }

  if (data?.url) {
    window.location.assign(data.url)
    return { success: true, message: 'Redirigiendo a Google...' }
  }

  return {
    success: false,
    message:
      'No se pudo iniciar la redirección con Google. Revisá la configuración de Auth en Supabase.',
  }
}

const AUTH_HINT_KEY = 'bl_auth_hint'

export function marcarSesionActivaHint(activa: boolean) {
  try {
    if (activa) localStorage.setItem(AUTH_HINT_KEY, '1')
    else localStorage.removeItem(AUTH_HINT_KEY)
  } catch {
    // Ignorar: hint visual opcional.
  }
}

export function tieneSesionActivaHint(): boolean {
  try {
    return localStorage.getItem(AUTH_HINT_KEY) === '1'
  } catch {
    return false
  }
}

export async function cerrarSesion(): Promise<void> {
  const { error } = await supabase.auth.signOut()
  marcarSesionActivaHint(false)
  if (error) throw error
}

export type ResultadoAuth =
  { success: true; confirmacionPendiente?: boolean } | { success: false; mensaje: string }

// Política de contraseñas compartida por registro y recuperación.
export const PASSWORD_MIN_LENGTH = 8
export const PASSWORD_MAX_LENGTH = 128

export function validarContrasena(password: string): string | null {
  if (password.length < PASSWORD_MIN_LENGTH) {
    return 'La contraseña debe tener al menos 8 caracteres e incluir letras y números.'
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return `La contraseña no puede tener más de ${PASSWORD_MAX_LENGTH} caracteres.`
  }
  if (!/[a-z]/i.test(password) || !/\d/.test(password)) {
    return 'La contraseña debe incluir letras y números.'
  }
  return null
}

function normalizarEmail(email: string): string {
  return email.trim().toLowerCase()
}

export async function registrarCuenta(
  email: string,
  password: string,
  next = '/mi-cv',
): Promise<ResultadoAuth> {
  const emailInvalido = validarEmail(email)
  if (emailInvalido) return { success: false, mensaje: emailInvalido }
  const contrasenaInvalida = validarContrasena(password)
  if (contrasenaInvalida) return { success: false, mensaje: contrasenaInvalida }

  const emailNormalizado = normalizarEmail(email)
  const siteUrl = obtenerUrlSitio()
  const confirmUrl = new URL('/auth/confirm', siteUrl)
  confirmUrl.searchParams.set('next', sanitizarRedirectInterno(next))
  const emailRedirectTo = confirmUrl.toString()
  logAuthDebug('signup:start', { siteUrl, emailRedirectTo, next })
  const { data, error } = await supabase.auth.signUp({
    email: emailNormalizado,
    password,
    options: { emailRedirectTo },
  })

  if (error) {
    const msg = (error.message || '').toLowerCase()
    const yaRegistrado =
      msg.includes('user already registered') ||
      msg.includes('already registered') ||
      msg.includes('duplicate key value')
    // Anti-enumeración: no confirmar si el email existe.
    if (yaRegistrado) {
      logAuthDebug('signup:already-registered-obfuscated')
      return { success: true, confirmacionPendiente: true }
    }
    logAuthError('signup:error', error, { siteUrl, emailRedirectTo })
    return { success: false, mensaje: formatAuthErrorForUi(error, traducirError(error)) }
  }
  // Si Supabase confirma por email antes de iniciar sesión, data.session viene
  // null y hay que avisarle al usuario que revise su casilla.
  const confirmacionPendiente = !data.session
  if (!confirmacionPendiente) marcarSesionActivaHint(true)
  return { success: true, confirmacionPendiente }
}

export async function iniciarSesion(email: string, password: string): Promise<ResultadoAuth> {
  const emailInvalido = validarEmail(email)
  if (emailInvalido) return { success: false, mensaje: emailInvalido }
  if (!password) return { success: false, mensaje: 'Ingresá tu contraseña.' }

  logAuthDebug('login:start', { email: normalizarEmail(email) })
  const { error } = await supabase.auth.signInWithPassword({
    email: normalizarEmail(email),
    password,
  })

  if (error) {
    logAuthError('login:error', error, { email: normalizarEmail(email) })
    return { success: false, mensaje: formatAuthErrorForUi(error, traducirError(error)) }
  }
  marcarSesionActivaHint(true)
  logAuthDebug('login:ok')
  return { success: true }
}

export async function reenviarConfirmacion(
  email: string,
  next = '/mi-cv',
): Promise<{ success: boolean; mensaje: string }> {
  const emailInvalido = validarEmail(email)
  if (emailInvalido) return { success: false, mensaje: emailInvalido }

  const siteUrl = obtenerUrlSitio()
  const emailRedirectTo = new URL('/auth/confirm', siteUrl)
  emailRedirectTo.searchParams.set('next', sanitizarRedirectInterno(next))
  const redirectTo = emailRedirectTo.toString()
  logAuthDebug('resend:start', { siteUrl, emailRedirectTo: redirectTo })
  const { error } = await supabase.auth.resend({
    type: 'signup',
    email: normalizarEmail(email),
    options: { emailRedirectTo: redirectTo },
  })

  if (error) {
    logAuthError('resend:error', error, { siteUrl, emailRedirectTo: redirectTo })
    return { success: false, mensaje: formatAuthErrorForUi(error, traducirError(error)) }
  }
  return {
    success: true,
    mensaje:
      'Si el correo es válido, te reenviamos un enlace de confirmación. Revisá tu bandeja de entrada y spam.',
  }
}

export async function solicitarCambioEmail(
  nuevoEmail: string,
): Promise<{ success: boolean; mensaje: string }> {
  const sesion = await obtenerSesionActiva()
  if (!sesion?.email) return { success: false, mensaje: 'Iniciá sesión para continuar.' }

  const emailInvalido = validarEmail(nuevoEmail)
  if (emailInvalido) return { success: false, mensaje: emailInvalido }

  const emailNormalizado = normalizarEmail(nuevoEmail)
  if (emailNormalizado === normalizarEmail(sesion.email)) {
    return { success: false, mensaje: 'Ese ya es tu correo actual.' }
  }

  const siteUrl = obtenerUrlSitio()
  const emailRedirectTo = new URL('/auth/confirm', siteUrl)
  emailRedirectTo.searchParams.set('next', '/cuenta')
  const { error } = await supabase.auth.updateUser(
    { email: emailNormalizado },
    { emailRedirectTo: emailRedirectTo.toString() },
  )

  if (error) {
    logAuthError('change-email:error', error)
    return { success: false, mensaje: formatAuthErrorForUi(error, traducirError(error)) }
  }

  return {
    success: true,
    mensaje:
      'Si el correo es válido, te enviamos un enlace para confirmar el cambio. Revisá la bandeja del nuevo correo.',
  }
}

export async function eliminarMiCuenta(): Promise<{ success: boolean; mensaje: string }> {
  const { data: sessionData } = await supabase.auth.getSession()
  const token = sessionData.session?.access_token
  if (!token) return { success: false, mensaje: 'Iniciá sesión para continuar.' }

  const res = await fetch('/api/cuenta/eliminar', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  })

  const payload = (await res.json().catch(() => null)) as { ok?: boolean; message?: string } | null
  if (!res.ok || !payload?.ok) {
    return { success: false, mensaje: payload?.message || 'No se pudo eliminar la cuenta.' }
  }

  try {
    await supabase.auth.signOut()
  } catch {
    // La cuenta ya fue eliminada.
  }
  marcarSesionActivaHint(false)
  return { success: true, mensaje: 'Tu cuenta fue eliminada.' }
}

export async function cambiarContrasenaConActual(
  passwordActual: string,
  passwordNueva: string,
): Promise<{ success: boolean; mensaje: string }> {
  const sesion = await obtenerSesionActiva()
  if (!sesion?.email) return { success: false, mensaje: 'Iniciá sesión para continuar.' }

  if (!passwordActual) return { success: false, mensaje: 'Ingresá tu contraseña actual.' }
  const contrasenaInvalida = validarContrasena(passwordNueva)
  if (contrasenaInvalida) return { success: false, mensaje: contrasenaInvalida }
  if (passwordActual === passwordNueva) {
    return { success: false, mensaje: 'La nueva contraseña debe ser diferente a la actual.' }
  }

  // Reautenticación: verifica la contraseña actual antes de permitir el cambio.
  const { error: loginError } = await supabase.auth.signInWithPassword({
    email: normalizarEmail(sesion.email),
    password: passwordActual,
  })
  if (loginError) {
    return { success: false, mensaje: 'La contraseña actual no es correcta.' }
  }

  const { error } = await supabase.auth.updateUser({ password: passwordNueva })
  if (error) {
    return { success: false, mensaje: formatAuthErrorForUi(error, traducirError(error)) }
  }
  return { success: true, mensaje: 'Tu contraseña se actualizó correctamente.' }
}
