import { supabase } from '../utils/supabase'
import type { Curriculum, FormatoCv, TonoCv } from '../utils/constants'
import { CATEGORIAS, esFormatoCv, esTonoCv } from '../utils/constants'
import type { CurriculumRow } from '../utils/database.types'
import { eliminarObjetoStorage } from '../utils/images'
import { normalizarEncuadre } from '../utils/encuadre-imagen'
import { traducirError } from './error.service'
import { extraerBaseCiudad, normalizarCiudad } from '../utils/formatters'

function esCategoriaRubro(value: unknown): value is NonNullable<Curriculum['rubros']>[number] {
  return typeof value === 'string' && CATEGORIAS.some((category) => category.value === value)
}

export function normalizarRubros(value: unknown): NonNullable<Curriculum['rubros']> {
  const items = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : []
  const vistos = new Set<string>()
  const rubros: NonNullable<Curriculum['rubros']> = []
  for (const item of items) {
    const v = typeof item === 'string' ? item.trim() : ''
    if (!v || vistos.has(v)) continue
    if (esCategoriaRubro(v)) {
      vistos.add(v)
      rubros.push(v)
    }
  }
  return rubros
}

export function tonoCvPorDefecto(formato: Curriculum['formato']): TonoCv {
  // Compat: los CVs Moderno ya se veían azules; el resto heredaba el índigo global.
  return formato === 'moderno' ? 'azul' : 'indigo'
}

export function resolverTonoCv(tono: string | undefined, formato: Curriculum['formato']): TonoCv {
  return esTonoCv(tono) ? tono : tonoCvPorDefecto(formato)
}

export function mapRowToCurriculum(row: CurriculumRow): Curriculum {
  const rubros = normalizarRubros(row.rubro)
  if (row.rubro && rubros.length === 0) {
    console.warn(`Rubro inválido para el curriculum ${row.id}: "${row.rubro}". Ignorando rubro.`)
  }

  const encuadre = normalizarEncuadre(row.foto_pos_x, row.foto_pos_y)
  const formato = esFormatoCv(row.formato) ? row.formato : undefined

  return {
    id: row.id,
    userId: row.user_id,
    nombre: row.nombre || '',
    ciudad: row.ciudad || '',
    rubros: rubros.length > 0 ? rubros : undefined,
    sobreMi: row.sobre_mi || undefined,
    habilidades: row.habilidades || undefined,
    experiencia: row.experiencia || undefined,
    disponibilidad: row.disponibilidad || undefined,
    whatsapp: row.whatsapp || undefined,
    foto: row.foto || undefined,
    activo: row.activo,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    email: row.email || undefined,
    direccion: row.direccion || undefined,
    nivelEstudios: row.nivel_estudios || undefined,
    idiomas: row.idiomas || undefined,
    movilidad: row.movilidad || undefined,
    formato,
    tono: resolverTonoCv(row.tono, formato),
    fotoPosX: encuadre.x,
    fotoPosY: encuadre.y,
  }
}

export type ResultadoCurriculums = {
  curriculums: Curriculum[]
  total: number
  paginaActual: number
  totalPaginas: number
}

export type FiltrosCurriculums = {
  ciudad?: string
  rubro?: string
  pagina?: number
  porPagina?: number
}

// Cartelera pública: CVs activos, ordenados por fecha, filtro por rubro/ciudad.
async function resolverVariantesCiudad(ciudadFiltro: string): Promise<string[]> {
  const full = ciudadFiltro.trim()
  const base = extraerBaseCiudad(full)
  const variantes = new Set<string>([full])
  if (base) variantes.add(base)

  // Buscar variantes reales guardadas en CVs activos (cubre "Base" vs "Base (Provincia)").
  try {
    let q = supabase
      .from('curriculums')
      .select('ciudad')
      .eq('activo', true)
      .not('ciudad', 'eq', '')
      .limit(100)
    // Si se eligió una provincia específica, no expandir a otras provincias.
    if (base && base !== full) {
      q = q.in('ciudad', [full, base])
    } else {
      q = q.ilike('ciudad', `${base || full}%`)
    }
    const { data } = await q
    for (const row of data || []) {
      const c = typeof row.ciudad === 'string' ? row.ciudad.trim() : ''
      if (!c) continue
      if (base && base !== full) {
        // Provincia especificada: solo misma ciudad (exacta o sin provincia).
        if (normalizarCiudad(c) === normalizarCiudad(full) || normalizarCiudad(extraerBaseCiudad(c)) === normalizarCiudad(base) && normalizarCiudad(c) === normalizarCiudad(base)) {
          variantes.add(c)
        }
      } else {
        // Sin provincia: cualquier variante con el mismo nombre base.
        if (normalizarCiudad(extraerBaseCiudad(c)) === normalizarCiudad(base || full)) {
          variantes.add(c)
        }
      }
    }
  } catch {
    // fallback a variantes básicas
  }

  return Array.from(variantes).filter(Boolean)
}

export async function obtenerCurriculumsActivos(
  opciones?: FiltrosCurriculums,
): Promise<ResultadoCurriculums> {
  const { ciudad, rubro, pagina = 1, porPagina = 12 } = opciones ?? {}
  const desde = (pagina - 1) * porPagina
  const hasta = desde + porPagina - 1

  // Solo las columnas que la card de la cartelera lee de verdad (ver
  // utils/cartelera.ts). Se excluyen direccion, nivel_estudios, idiomas,
  // movilidad, formato y la columna muerta edad para no traer JSON de más por
  // página, que es lo que se ve al scrollear en 4G. sobre_mi sí viaja (máx.
  // 300 caracteres) porque la preview lo muestra primero.
  const CAMPOS_CARTELERA =
    'id, user_id, nombre, ciudad, rubro, sobre_mi, habilidades, experiencia, disponibilidad, whatsapp, email, foto, activo, updated_at, foto_pos_x, foto_pos_y'

  let q = supabase
    .from('curriculums')
    .select(CAMPOS_CARTELERA, { count: 'exact' })
    .eq('activo', true)
    .order('created_at', { ascending: false })
    .range(desde, hasta)
  // Excluir los que no(locaron ciudad solo tiene sentido sin filtro: con el
  // filtro puesto, la condición es redundante y solo agrega trabajo al planner.
  const ciudadFiltro = typeof ciudad === 'string' ? ciudad.trim() : ''
  if (ciudadFiltro) {
    const variantes = await resolverVariantesCiudad(ciudadFiltro)
    if (variantes.length === 1) q = q.eq('ciudad', variantes[0])
    else q = q.in('ciudad', variantes)
  } else {
    q = q.not('ciudad', 'eq', '')
  }
  const rubroFiltro = typeof rubro === 'string' ? rubro.trim() : ''
  if (rubroFiltro && esCategoriaRubro(rubroFiltro)) {
    q = q.or(`rubro.eq.${rubroFiltro},rubro.like.${rubroFiltro},%,rubro.like.%,${rubroFiltro},%,rubro.like.%,${rubroFiltro}`)
  }
  const { data, error, count } = await q

  if (error) {
    console.error('Error obteniendo curriculums:', error)
    return {
      curriculums: [],
      total: 0,
      paginaActual: pagina,
      totalPaginas: 0,
    }
  }

  return {
    curriculums: (data || []).map((row) => mapRowToCurriculum(row as CurriculumRow)),
    total: count ?? 0,
    paginaActual: pagina,
    totalPaginas: count != null ? Math.max(1, Math.ceil(count / porPagina)) : 1,
  }
}

// CV del usuario logueado (activo o inactivo, para el panel del postulante).
export async function obtenerCurriculumPropio(): Promise<Curriculum | null> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return null

  const { data, error } = await supabase
    .from('curriculums')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()

  if (error || !data) return null
  return mapRowToCurriculum(data)
}

// Devuelve true si el usuario logueado tiene un CV guardado (activo u oculto).
// Select liviano usado por el destino post-login: un usuario con CV debe caer
// en su panel (/busqueda-laboral/mi-cv), no en el dashboard de comercio.
export async function tieneCurriculumGuardado(): Promise<boolean> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return false

  const { data } = await supabase
    .from('curriculums')
    .select('id')
    .eq('user_id', user.id)
    .maybeSingle()

  return !!data
}

// CV público por id, para la página del CV completo (/busqueda-laboral/[id]).
// Retorna el CV con su estado: 'activo', 'oculto' (dueño lo desactivó) o 'no_existe'.
export async function obtenerCurriculumPublico(id: string): Promise<{
  cv: Curriculum | null
  estado: 'activo' | 'oculto' | 'no_existe'
}> {
  const { data, error } = await supabase.from('curriculums').select('*').eq('id', id).maybeSingle()

  if (error || !data) return { cv: null, estado: 'no_existe' }

  if (!data.activo) return { cv: mapRowToCurriculum(data), estado: 'oculto' }

  return { cv: mapRowToCurriculum(data), estado: 'activo' }
}

export type DatosCurriculum = {
  nombre: string
  ciudad: string
  rubros?: string[]
  sobreMi?: string
  habilidades?: string
  experiencia?: string
  disponibilidad?: string
  whatsapp: string
  email?: string
  direccion?: string
  nivelEstudios?: string
  idiomas?: string
  movilidad?: string
  formato?: string
  tono?: string
  fotoPosX?: number
  fotoPosY?: number
}

export type ResultadoCurriculum =
  { success: true; message: string; curriculum?: Curriculum } | { success: false; message: string }

function validarDatos(datos: DatosCurriculum): string | null {
  if (!datos.nombre.trim()) {
    return 'Escribí tu nombre completo.'
  }
  if (!datos.ciudad.trim()) {
    return 'Escribí tu ciudad o localidad.'
  }
  // El WhatsApp es obligatorio: es el único canal de contacto que el comercio
  // tiene para avisarle a la persona, y sin él el CV es inútil.
  if (!datos.whatsapp.trim()) {
    return 'Escribí tu WhatsApp de contacto.'
  }
  const rubros = normalizarRubros(datos.rubros)
  const enviados = (datos.rubros ?? []).filter((r) => r.trim().length > 0)
  if (enviados.length > 0 && rubros.length !== enviados.length) {
    return 'Alguno de los rubros seleccionados no es válido.'
  }
  if (datos.tono && !esTonoCv(datos.tono)) {
    return 'La tonalidad seleccionada no es válida.'
  }
  return null
}

// Crea o actualiza el CV del usuario logueado (1 CV por cuenta, UNIQUE user_id).
export async function guardarCurriculum(
  datos: DatosCurriculum,
  foto?: string,
): Promise<ResultadoCurriculum> {
  const errorValidacion = validarDatos(datos)
  if (errorValidacion) {
    return { success: false, message: errorValidacion }
  }

  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, message: 'Iniciá sesión para publicar tu CV.' }
  }

  const encuadre = normalizarEncuadre(datos.fotoPosX, datos.fotoPosY)
  const formato = esFormatoCv(datos.formato) ? datos.formato : 'clasico'

  const valores = {
    user_id: user.id,
    nombre: datos.nombre.trim(),
    ciudad: normalizarCiudad(datos.ciudad),
    rubro: normalizarRubros(datos.rubros).join(','),
    sobre_mi: datos.sobreMi?.trim() || '',
    habilidades: datos.habilidades?.trim() || '',
    experiencia: datos.experiencia?.trim() || '',
    disponibilidad: datos.disponibilidad?.trim() || '',
    whatsapp: datos.whatsapp.trim(),
    foto: foto || '',
    updated_at: new Date().toISOString(),
    email: datos.email?.trim() || '',
    direccion: datos.direccion?.trim() || '',
    nivel_estudios: datos.nivelEstudios?.trim() || '',
    idiomas: datos.idiomas?.trim() || '',
    movilidad: datos.movilidad === 'No' ? '' : datos.movilidad?.trim() || '',
    formato,
    tono: resolverTonoCv(datos.tono, formato),
    foto_pos_x: encuadre.x,
    foto_pos_y: encuadre.y,
  }

  let { data, error } = await supabase
    .from('curriculums')
    .upsert(valores, { onConflict: 'user_id' })
    .select()
    .maybeSingle()

  // Compat: si la migración de `tono` aún no se ejecutó, reintentar sin el campo.
  if (error && /tono/i.test(error.message || '')) {
    const { tono: _tono, ...sinTono } = valores
    ;({ data, error } = await supabase
      .from('curriculums')
      .upsert(sinTono, { onConflict: 'user_id' })
      .select()
      .maybeSingle())
  }

  if (error) {
    return { success: false, message: traducirError(error) }
  }

  return {
    success: true,
    message: 'Tu CV se guardó correctamente.',
    curriculum: mapRowToCurriculum(data),
  }
}

// Activa/desactiva el CV (clave: al conseguir trabajo sale de la cartelera).
export async function cambiarEstadoCurriculum(activo: boolean): Promise<ResultadoCurriculum> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, message: 'Iniciá sesión para continuar.' }
  }

  const { data, error } = await supabase
    .from('curriculums')
    .update({ activo, updated_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .select()
    .maybeSingle()

  if (error || !data) {
    return { success: false, message: traducirError(error) }
  }

  return {
    success: true,
    message: activo
      ? 'Tu CV está publicado en la cartelera.'
      : 'Tu CV ya no aparece en la cartelera.',
    curriculum: mapRowToCurriculum(data),
  }
}

// Guarda solo el encuadre de la foto (foto_pos_x / foto_pos_y).
//
// Se llama al soltar el arrastre, no en el submit: si el encuadre solo se
// persistiera al guardar el formulario, apretar "Cancelar" lo descartaba en
// silencio y el postulante tenía que volver a hacerlo. Son dos columnas, así que
// el costo es despreciable.
//
// No toca updated_at a propósito: la foto no cambió y la URL tampoco, así que no
// hay nada que invalidar en caché.
export async function guardarEncuadreFoto(
  fotoPosX: number,
  fotoPosY: number,
): Promise<{ success: boolean; message: string }> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, message: 'Iniciá sesión para continuar.' }
  }

  const encuadre = normalizarEncuadre(fotoPosX, fotoPosY)
  const { error } = await supabase
    .from('curriculums')
    .update({
      foto_pos_x: encuadre.x,
      foto_pos_y: encuadre.y,
    })
    .eq('user_id', user.id)

  if (error) {
    return { success: false, message: traducirError(error) }
  }
  return { success: true, message: 'Encuadre guardado.' }
}

// Cambia solo la plantilla visual del CV (clave: se usa desde el toggle de
// la vista de preview sin pasar por el formulario).
export async function actualizarFormatoCurriculum(
  formato: FormatoCv,
): Promise<ResultadoCurriculum> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, message: 'Iniciá sesión para continuar.' }
  }

  const { data, error } = await supabase
    .from('curriculums')
    .update({ formato, updated_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .select()
    .maybeSingle()

  if (error || !data) {
    return { success: false, message: traducirError(error) }
  }

  return {
    success: true,
    message: 'Plantilla del CV actualizada.',
    curriculum: mapRowToCurriculum(data),
  }
}

// Cambia solo la tonalidad de color del CV (se usa desde el selector de la
// vista de preview sin pasar por el formulario).
export async function actualizarTonoCurriculum(
  tono: TonoCv,
): Promise<ResultadoCurriculum> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, message: 'Iniciá sesión para continuar.' }
  }

  const { data, error } = await supabase
    .from('curriculums')
    .update({ tono, updated_at: new Date().toISOString() })
    .eq('user_id', user.id)
    .select()
    .maybeSingle()

  if (error || !data) {
    // Compat: si la migración de `tono` aún no se ejecutó, no romper la UI.
    if (error && /tono|column/i.test(error.message || '')) {
      return {
        success: false,
        message:
          'La tonalidad se verá en la vista previa, pero falta aplicar la migración en la base de datos para guardarla.',
      }
    }
    return { success: false, message: traducirError(error) }
  }

  return {
    success: true,
    message: 'Tonalidad del CV actualizada.',
    curriculum: mapRowToCurriculum(data),
  }
}

export async function eliminarCurriculum(): Promise<{
  success: boolean
  message: string
}> {
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) {
    return { success: false, message: 'Iniciá sesión para continuar.' }
  }

  const { data: cv } = await supabase
    .from('curriculums')
    .select('foto')
    .eq('user_id', user.id)
    .maybeSingle()

  const { error } = await supabase.from('curriculums').delete().eq('user_id', user.id)

  if (error) {
    return { success: false, message: traducirError(error) }
  }

  if (cv?.foto) {
    await eliminarObjetoStorage(cv.foto)
  }

  return { success: true, message: 'Tu CV fue eliminado.' }
}
