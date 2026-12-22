import type { Curriculum, FormatoCv, TonoCv } from './constants'
import { CATEGORIAS, COLORES_CATEGORIAS, esTonoCv } from './constants'
import { escapeHtml, calcularIniciales, construirLinkWhatsApp } from './formatters'
import { fotoConVersion } from './images'
import { estiloEncuadre, normalizarEncuadre } from './encuadre-imagen'

// Renderer unico del CV completo.
// Produce el HTML de la tarjeta del CV para vistas publicas, ejemplo y preview.

const ICONOS = {
  pin: `<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>`,
  mail: `<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="4" width="20" height="16" rx="2"></rect><polyline points="22,6 12,13 2,6"></polyline></svg>`,
  phone: `<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"></path></svg>`,
  wa: `<svg class="w-4 h-4 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.52 3.48A11.94 11.94 0 0012.02 0C5.39 0 .02 5.37.02 12c0 2.12.55 4.19 1.6 6.02L0 24l6.15-1.6A11.95 11.95 0 0012.01 24C18.64 24 24 18.63 24 12c0-3.2-1.24-6.21-3.48-8.52zM12.01 21.8c-1.86 0-3.68-.5-5.27-1.44l-.38-.23-3.65.95.97-3.56-.25-.37A9.77 9.77 0 012.22 12c0-5.4 4.39-9.8 9.8-9.8 2.62 0 5.08 1.02 6.93 2.88A9.73 9.73 0 0121.8 12c0 5.4-4.39 9.8-9.79 9.8zm5.37-7.34c-.29-.15-1.73-.86-2-.96-.27-.1-.46-.15-.66.15-.2.29-.76.96-.93 1.16-.17.2-.34.22-.63.07-.29-.15-1.24-.46-2.36-1.45-.87-.78-1.46-1.74-1.63-2.03-.17-.29-.02-.45.13-.6.13-.13.29-.34.44-.51.15-.17.2-.29.29-.49.1-.2.05-.37-.02-.52-.07-.15-.66-1.59-.91-2.18-.24-.58-.49-.5-.66-.5h-.56c-.2 0-.52.07-.79.37-.27.29-1.04 1.02-1.04 2.49 0 1.47 1.07 2.89 1.22 3.09.15.2 2.1 3.2 5.08 4.49.71.31 1.27.49 1.7.63.71.23 1.36.2 1.87.12.57-.08 1.73-.71 1.98-1.39.24-.68.24-1.27.17-1.39-.07-.12-.27-.2-.56-.35z"/></svg>`,
  brief: `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 00-2-2h-4a2 2 0 00-2 2v16"/></svg>`,
  spark: `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l1.8 4.6L18.5 8l-4.1 3.4 1.3 5.1L12 13.6 8.3 16.5l1.3-5.1L5.5 8l4.7-1.4L12 2z"/></svg>`,
  user: `<svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
} as const

export function etiquetaRubro(rubros: Curriculum['rubros']): string {
  if (!rubros || rubros.length === 0) return ''
  return rubros
    .map((r) => CATEGORIAS.find((cat) => cat.value === r)?.label || 'Otros')
    .join(', ')
}

export function colorRubro(rubros: Curriculum['rubros']) {
  const first = rubros?.[0]
  return COLORES_CATEGORIAS[first as keyof typeof COLORES_CATEGORIAS] || COLORES_CATEGORIAS.otros
}

const TAMANOS_AVATAR = { compacto: 44, normal: 96, hero: 120 }

function avatarHtml(
  cv: Curriculum,
  tamano: 'compacto' | 'normal' | 'hero',
  lazy: boolean,
): string {
  const clases =
    tamano === 'compacto'
      ? 'w-11 h-11 shrink-0 rounded-full object-cover ring-2 ring-accent/30'
      : tamano === 'hero'
        ? 'w-28 h-28 sm:w-32 sm:h-32 rounded-full object-cover'
        : 'w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover ring-4 ring-accent/30'
  const tieneFoto =
    typeof cv.foto === 'string' &&
    (cv.foto.startsWith('https://') || cv.foto.startsWith('data:image/'))
  if (tieneFoto) {
    const ancho = TAMANOS_AVATAR[tamano]
    const carga = lazy
      ? 'loading="lazy" decoding="async"'
      : 'loading="eager" fetchpriority="high" decoding="async"'
    return `<img src="${escapeHtml(fotoConVersion(cv.foto as string, cv.updatedAt))}" alt="Foto de ${escapeHtml(cv.nombre)}" class="${clases}" style="${estiloEncuadre(normalizarEncuadre(cv.fotoPosX, cv.fotoPosY))}" ${carga} width="${ancho}" height="${ancho}" />`
  }
  const iniciales = calcularIniciales(cv.nombre || 'CV')
  const clasesInit =
    tamano === 'compacto'
      ? 'w-11 h-11 shrink-0 rounded-full flex items-center justify-center text-sm font-bold ring-2 ring-accent/30'
      : tamano === 'hero'
        ? 'w-28 h-28 sm:w-32 sm:h-32 rounded-full flex items-center justify-center text-4xl font-bold'
        : 'w-20 h-20 sm:w-24 sm:h-24 rounded-full flex items-center justify-center text-3xl sm:text-4xl font-bold ring-4 ring-accent/30'
  const style =
    tamano === 'hero'
      ? 'background:linear-gradient(135deg,var(--accent),var(--cv-modern-cyan,#06b6d4));color:var(--accent-contrast)'
      : 'background:var(--accent);color:var(--accent-contrast)'
  return `<div class="${clasesInit}" style="${style}">${escapeHtml(iniciales)}</div>`
}

function chip(icono: string, valor: string): string {
  return `<span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium" style="background:var(--surface);color:var(--secondary)">${icono}${escapeHtml(valor)}</span>`
}

function pill(valor: string): string {
  return `<span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold tracking-wide" style="background:var(--accent-soft);color:var(--accent-text);border:1px solid color-mix(in srgb,var(--accent) 20%,transparent)">${escapeHtml(valor)}</span>`
}

function bloqueClasico(titulo: string, contenido: string): string {
  return `<div class="border-l-2 border-accent pl-4 py-1 rounded-r-xl" style="background:var(--surface)"><p class="text-[10px] uppercase font-bold tracking-wider mb-1" style="color:var(--accent-text)">${titulo}</p><p class="text-sm leading-relaxed whitespace-pre-line" style="color:var(--secondary)">${escapeHtml(contenido)}</p></div>`
}

function bloqueModerno(titulo: string, contenido: string, icono: string = ICONOS.spark): string {
  return `<section class="rounded-2xl p-5 sm:p-6" style="background:color-mix(in srgb,var(--surface) 75%,transparent);border:1px solid var(--border-strong);box-shadow:0 1px 2px rgba(0,0,0,0.04)">
    <div class="flex items-center gap-3 mb-4">
      <div class="flex h-9 w-9 items-center justify-center rounded-xl" style="background:var(--accent-soft);color:var(--accent-text);border:1px solid color-mix(in srgb,var(--accent) 18%,transparent)">${icono}</div>
      <h2 class="text-sm font-bold tracking-tight" style="color:var(--primary)">${titulo}</h2>
    </div>
    <p class="text-sm leading-relaxed whitespace-pre-line" style="color:var(--secondary)">${escapeHtml(contenido)}</p>
  </section>`
}

function bloqueCompacto(titulo: string, contenido: string): string {
  return `<div class="flex items-start gap-2.5"><span class="w-[88px] shrink-0 pt-0.5 text-[9px] uppercase font-bold tracking-wider" style="color:var(--accent-text)">${titulo}</span><p class="text-xs leading-relaxed whitespace-pre-line" style="color:var(--secondary)">${escapeHtml(contenido)}</p></div>`
}

function bloques(cv: Curriculum, formato: FormatoCv, columnas: 1 | 2 = 1): string {
  const secciones: Array<[string, string, string]> = []
  if (cv.sobreMi) secciones.push(['Sobre mí', cv.sobreMi, ICONOS.user])
  if (cv.habilidades) secciones.push(['Habilidades', cv.habilidades, ICONOS.spark])
  if (cv.experiencia) secciones.push(['Experiencia', cv.experiencia, ICONOS.brief])
  if (cv.disponibilidad) secciones.push(['Disponibilidad', cv.disponibilidad, ICONOS.pin])
  if (secciones.length === 0) return ''
  if (formato === 'compacto') {
    return `<div class="px-5 pb-5 space-y-2.5">${secciones
      .map(([t, c]) => bloqueCompacto(t, c))
      .join('')}</div>`
  }
  if (formato === 'moderno') {
    const layout = columnas === 2 ? 'grid grid-cols-1 xl:grid-cols-2 gap-4' : 'space-y-4'
    return `<div class="px-6 sm:px-8 pb-6 lg:px-0 ${layout}">${secciones
      .map(([t, c, icono]) => bloqueModerno(t, c, icono))
      .join('')}</div>`
  }
  return `<div class="px-6 sm:px-8 pb-6 space-y-4">${secciones
    .map(([t, c]) => bloqueClasico(t, c))
    .join('')}</div>`
}

function datoComp(label: string, valor: string): string {
  return `<div><p class="text-[10px] uppercase font-bold tracking-wider" style="color:var(--tertiary)">${label}</p><p class="text-sm font-medium mt-0.5" style="color:var(--secondary)">${escapeHtml(valor)}</p></div>`
}

function datosComplementarios(cv: Curriculum, formato: FormatoCv): string {
  const pad = formato === 'compacto' ? 'px-5 pb-5' : formato === 'moderno' ? 'px-6 sm:px-8 pb-6 lg:px-0' : 'px-6 sm:px-8 pb-6'
  const datos: Array<[string, string]> = []
  if (cv.nivelEstudios) datos.push(['Estudios', cv.nivelEstudios])
  if (cv.movilidad && cv.movilidad !== 'No') datos.push(['Movilidad', cv.movilidad])
  if (cv.idiomas) datos.push(['Idiomas', cv.idiomas])
  if (cv.direccion) datos.push(['Dirección', cv.direccion])
  if (datos.length === 0) return ''
  const gridCols = formato === 'moderno' ? 'grid-cols-1' : 'grid-cols-1 sm:grid-cols-2'
  return `<div class="${pad}"><div class="grid ${gridCols} gap-y-3 gap-x-4 p-4 rounded-2xl" style="background:var(--surface);border:1px solid var(--border)">${datos
    .map(([l, v]) => datoComp(l, v))
    .join('')}</div></div>`
}

function chipsHtml(cv: Curriculum, formato: FormatoCv): string {
  if (formato === 'compacto' || formato === 'moderno') return ''
  const chips: string[] = []
  if (cv.ciudad) chips.push(chip(ICONOS.pin, cv.ciudad))
  if (cv.email) chips.push(chip(ICONOS.mail, cv.email))
  if (chips.length === 0) return ''
  return `<div class="px-6 sm:px-8 pb-5"><div class="flex flex-wrap justify-center gap-2">${chips.join('')}</div></div>`
}

function contactoWa(cv: Curriculum, estilo: 'normal' | 'hero' = 'normal'): string {
  if (!cv.whatsapp) return ''
  const href = construirLinkWhatsApp(cv.whatsapp, cv.nombre)
  if (estilo === 'hero') {
    return `<a href="${href}" target="_blank" rel="noopener" class="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-2xl text-sm font-bold transition-all active:scale-[0.98] cursor-pointer touch-manipulation" style="background:#25d366;color:#ffffff;box-shadow:0 8px 24px -10px rgba(37,211,102,0.6)">${ICONOS.wa} Contactar por WhatsApp</a>`
  }
  return `<a href="${href}" target="_blank" rel="noopener" class="flex items-center justify-center gap-2 px-4 py-3 min-h-[48px] rounded-2xl text-sm font-bold transition-all active:scale-[0.98] cursor-pointer touch-manipulation" style="background:#25d366;color:#ffffff">${ICONOS.wa} Contactar por WhatsApp</a>`
}

function contactoEmail(cv: Curriculum): string {
  if (!cv.email) return ''
  return `<a href="mailto:${escapeHtml(cv.email)}" class="inline-flex w-full sm:w-auto items-center justify-center gap-2 px-5 py-3 min-h-[48px] rounded-2xl text-sm font-semibold transition-all active:scale-[0.98] cursor-pointer touch-manipulation" style="background:var(--surface);color:var(--primary);border:1px solid var(--border-strong)">${ICONOS.mail} Enviar email</a>`
}

function encabezado(cv: Curriculum, formato: FormatoCv, lazy: boolean): string {
  const nombre = `<h1 class="${formato === 'compacto' ? '' : 'mt-5'} text-3xl sm:text-4xl font-extrabold break-words tracking-tight" style="color:var(--primary)">${escapeHtml(cv.nombre)}</h1>`

  if (formato === 'compacto') {
    const detalle = [cv.ciudad, cv.email].filter(Boolean).join(' · ')
    return `<div class="px-5 pt-5"><div class="flex items-center gap-4">${avatarHtml(
      cv,
      'compacto',
      lazy,
    )}<div class="min-w-0 text-left"><h1 class="text-lg font-bold break-words" style="color:var(--primary)">${escapeHtml(
      cv.nombre,
    )}</h1>${detalle ? `<p class="text-xs mt-0.5" style="color:var(--tertiary)">${escapeHtml(detalle)}</p>` : ''}</div></div></div>`
  }

  if (formato === 'moderno') {
    const rubro = etiquetaRubro(cv.rubros)
    const tagline = rubro
      ? `${rubro} con perfil listo para nuevas oportunidades.`
      : 'Perfil profesional listo para nuevas oportunidades.'
    const franja = `<div style="height:6px;background:linear-gradient(90deg,var(--accent),var(--cv-modern-cyan,#06b6d4),var(--accent))"></div>`
    const eyebrow = `<p class="inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.18em] uppercase" style="color:var(--accent-text)"><span style="display:inline-block;width:24px;height:2px;border-radius:9999px;background:var(--accent)"></span>${escapeHtml(rubro || 'Perfil profesional')}</p>`
    const subtitulo = cv.ciudad
      ? `<p class="mt-3 inline-flex items-center gap-2 text-sm font-medium" style="color:var(--secondary)"><span style="color:var(--accent-text)">${ICONOS.pin}</span>${escapeHtml(cv.ciudad)}</p>`
      : ''
    const acciones = (cv.whatsapp || cv.email)
      ? `<div class="mt-6 flex flex-col sm:flex-row flex-wrap items-center justify-center md:justify-start gap-3">${contactoWa(cv, 'hero')}${contactoEmail(cv)}</div>`
      : ''
    const pills = [
      cv.disponibilidad ? pill(cv.disponibilidad) : '',
      cv.movilidad && cv.movilidad !== 'No' ? pill(`Movilidad: ${cv.movilidad}`) : '',
    ].filter(Boolean).join('')

    return `${franja}
    <div class="relative overflow-hidden px-6 sm:px-8 pt-8 pb-6 md:px-10 md:pt-10" style="background:radial-gradient(ellipse 70% 60% at 20% 0%, color-mix(in srgb,var(--accent) 16%,transparent), transparent 60%), radial-gradient(ellipse 40% 40% at 85% 10%, color-mix(in srgb,var(--cv-modern-cyan,#06b6d4) 14%,transparent), transparent 60%), linear-gradient(180deg,var(--accent-soft),transparent 75%)">
      <div class="absolute -top-10 -right-10 h-40 w-40 rounded-full" style="background:color-mix(in srgb,var(--accent) 8%,transparent);filter:blur(10px)" aria-hidden="true"></div>
      <div class="relative flex flex-col items-center text-center md:flex-row md:items-start md:text-left md:gap-8">
        <div class="shrink-0">
          <div class="rounded-full p-[4px]" style="background:linear-gradient(135deg,var(--accent),var(--cv-modern-cyan,#06b6d4));box-shadow:0 14px 36px -12px rgba(0,0,0,0.35)">
            ${avatarHtml(cv, 'hero', lazy)}
          </div>
        </div>
        <div class="min-w-0 flex-1">
          ${eyebrow}
          ${nombre}
          <p class="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed" style="color:var(--secondary)">${escapeHtml(tagline)}</p>
          ${subtitulo}
          ${pills ? `<div class="mt-4 flex flex-wrap justify-center md:justify-start gap-2">${pills}</div>` : ''}
          ${acciones}
        </div>
      </div>
    </div>`
  }

  // clasico
  return `<div class="p-6 sm:p-8 flex flex-col items-center text-center">${avatarHtml(
    cv,
    'normal',
    lazy,
  )}${nombre.replace('text-3xl sm:text-4xl', 'text-2xl sm:text-3xl mt-4')}</div>`
}

function resolverTono(cv: Curriculum, formato: FormatoCv): TonoCv {
  if (esTonoCv(cv.tono)) return cv.tono
  // Compat: Moderno ya se veía azul; Clásico/Compacto heredaban el índigo global.
  return formato === 'moderno' ? 'azul' : 'indigo'
}

export function renderCvHtml(
  cv: Curriculum,
  formato: FormatoCv = 'clasico',
  opciones: { lazy?: boolean } = {},
): string {
  const lazy = opciones.lazy !== false
  const tono = resolverTono(cv, formato)
  if (formato === 'moderno') {
    const leftCol = `${chipsHtml(cv, formato)}${datosComplementarios(cv, formato)}`
    const hasLeft = !!(cv.nivelEstudios || (cv.movilidad && cv.movilidad !== 'No') || cv.idiomas || cv.direccion)
    const rightCol = bloques(cv, formato, hasLeft ? 1 : 2)
    const body = hasLeft
      ? `<div class="lg:grid lg:grid-cols-[280px_minmax(0,1fr)] lg:gap-10 lg:px-8 lg:pb-8"><div class="lg:pt-2">${leftCol}</div><div>${rightCol}</div></div>`
      : `<div class="md:px-8 md:pb-8"><div class="max-w-6xl mx-auto">${rightCol}</div></div>`
    return `<div class="cv-moderno cv-tono-${tono}">${encabezado(cv, formato, lazy)}${body}</div>`
  }
  const html = `${encabezado(cv, formato, lazy)}${chipsHtml(cv, formato)}${bloques(
    cv,
    formato,
  )}${datosComplementarios(cv, formato)}${
    cv.whatsapp
      ? `<div class="${formato === 'compacto' ? 'px-5 pb-5' : 'px-6 sm:px-8 pb-6'}">${contactoWa(cv)}</div>`
      : ''
  }`
  return `<div class="cv-tono-${tono}">${html}</div>`
}
