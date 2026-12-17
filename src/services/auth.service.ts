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

export async function obtenerSesionActiva() {
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser()

  if (error && error.status !== 401) throw error
  const sesion = user ? { id: user.id, email: user.email ?? '' } : null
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
  const { error } = await supabase.auth.signInWithOAuth({
    provider,
    options: { redirectTo: redirectTo.toString() },
  })

  if (error) {
    logAuthError('oauth:error', error, { provider, redirectTo: redirectTo.toString() })
    return { success: false, message: formatAuthErrorForUi(error, traducirError(error)) }
  }
  return { success: true, message: 'Redirigiendo...' }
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
export function validarContrasena(password: string): string | null {
  if (password.length < 8) {
    return 'La contraseña debe tener al menos 8 caracteres e incluir letras y números.'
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
    mensaje: 'Te reenviamos el correo de confirmación. Revisá tu bandeja de entrada y spam.',
  }
}
