// Modo demo de /mi-cv (solo desarrollo/UI): permite ver y probar el panel
// completo sin cuenta de Supabase. Los cambios viven en memoria: nada se
// persiste ni se envía a ningún servidor.
import type { CategoriaRubro, Curriculum } from '../../utils/constants'
import { CATEGORIAS, esFormatoCv, esTonoCv } from '../../utils/constants'
import { CV_EJEMPLO } from '../../utils/cartelera'
import type { DatosCurriculum } from '../../services/curriculum.service'

export const DEMO_USER_ID = 'demo-user'

// Se activa con /mi-cv?demo=1.
export function esModoDemo(): boolean {
  try {
    return new URLSearchParams(window.location.search).get('demo') === '1'
  } catch {
    return false
  }
}

// Datos de partida: el mismo CV de ejemplo de la cartelera, para que la vista
// se vea poblada y con contenido realista.
export function crearCurriculumDemo(): Curriculum {
  const ahora = new Date().toISOString()
  return {
    id: 'demo-cv',
    userId: DEMO_USER_ID,
    nombre: CV_EJEMPLO.nombre,
    ciudad: CV_EJEMPLO.ciudad,
    rubros: CV_EJEMPLO.rubros,
    sobreMi: CV_EJEMPLO.sobreMi,
    habilidades: CV_EJEMPLO.habilidades,
    experiencia: CV_EJEMPLO.experiencia,
    disponibilidad: CV_EJEMPLO.disponibilidad,
    whatsapp: '+54 9 351 123 4567',
    email: CV_EJEMPLO.email,
    direccion: 'Av. General Paz 1234, Córdoba',
    nivelEstudios: 'Secundario completo',
    idiomas: 'Inglés intermedio',
    movilidad: 'Moto',
    activo: true,
    createdAt: ahora,
    updatedAt: ahora,
    formato: 'moderno',
    tono: 'azul',
    fotoPosX: 50,
    fotoPosY: 50,
  }
}

function normalizarRubrosDemo(rubros: string[] | undefined): CategoriaRubro[] {
  const valores = rubros ?? []
  return valores.filter((valor): valor is CategoriaRubro =>
    CATEGORIAS.some((categoria) => categoria.value === valor),
  )
}

// Aplica los datos del formulario sobre el CV en memoria, igual que
// guardarCurriculum() haría contra Supabase.
export function actualizarCurriculumDemo(
  base: Curriculum | null,
  datos: DatosCurriculum,
  foto?: string,
): Curriculum {
  const ahora = new Date().toISOString()
  const previo = base ?? crearCurriculumDemo()
  return {
    ...previo,
    id: previo.id,
    userId: DEMO_USER_ID,
    nombre: datos.nombre,
    ciudad: datos.ciudad,
    rubros: normalizarRubrosDemo(datos.rubros),
    sobreMi: datos.sobreMi?.trim() || undefined,
    habilidades: datos.habilidades?.trim() || undefined,
    experiencia: datos.experiencia?.trim() || undefined,
    disponibilidad: datos.disponibilidad?.trim() || undefined,
    whatsapp: datos.whatsapp,
    foto,
    email: datos.email?.trim() || undefined,
    direccion: datos.direccion?.trim() || undefined,
    nivelEstudios: datos.nivelEstudios?.trim() || undefined,
    idiomas: datos.idiomas?.trim() || undefined,
    movilidad: datos.movilidad === 'No' ? undefined : datos.movilidad?.trim() || undefined,
    formato: esFormatoCv(datos.formato) ? datos.formato : 'clasico',
    tono: esTonoCv(datos.tono) ? datos.tono : 'azul',
    fotoPosX: datos.fotoPosX,
    fotoPosY: datos.fotoPosY,
    updatedAt: ahora,
  }
}

// El render del CV solo pinta fotos https:// o data: (ver utils/cv-render.ts),
// así que en demo la foto elegida se convierte a data URL para poder verla.
export function blobADataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('No se pudo leer la imagen.'))
    reader.onload = () => resolve(String(reader.result || ''))
    reader.readAsDataURL(blob)
  })
}
