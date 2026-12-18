import type { Curriculum } from './constants'
import { CATEGORIAS } from './constants'
import { escapeHtml, construirLinkWhatsApp, calcularIniciales } from './formatters'
import { fotoConVersion } from './images'
import { estiloEncuadre, normalizarEncuadre } from './encuadre-imagen'

const ICONO_WA = `<svg class="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.52.149-.174.198-.298.297-.497.1-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>`

const ICONO_PIN = `<svg class="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"></path><path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>`

function etiquetaRubro(rubros: Curriculum['rubros']): string {
  if (!rubros || rubros.length === 0) return ''
  return rubros
    .map((r) => CATEGORIAS.find((cat) => cat.value === r)?.label || 'Otros')
    .filter(Boolean)
    .slice(0, 2)
    .join(' · ')
}

function tagsDesdeTexto(texto: string, max = 4): string[] {
  if (!texto) return []
  return texto
    .split(/[,;\n·|]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 1 && t.length < 28)
    .slice(0, max)
}

function avatar( cur: Curriculum, nombreEsc: string): string {
  const fotoValida =
    typeof cur.foto === 'string' &&
    (cur.foto.startsWith('https://') || cur.foto.startsWith('data:image/'))
  if (fotoValida) {
    return `<img src="${escapeHtml(fotoConVersion(cur.foto as string, cur.updatedAt))}" alt="Foto de ${nombreEsc}" loading="lazy" decoding="async" width="72" height="72" class="w-[72px] h-[72px] rounded-full object-cover" style="${estiloEncuadre(normalizarEncuadre(cur.fotoPosX, cur.fotoPosY))}" />`
  }
  const iniciales = escapeHtml(calcularIniciales(cur.nombre))
  return `<div class="w-[72px] h-[72px] rounded-full flex items-center justify-center text-xl font-extrabold" style="background:linear-gradient(135deg,var(--accent),var(--cv-modern-cyan,#06b6d4));color:var(--accent-contrast)">${iniciales}</div>`
}

function tagHtml(texto: string): string {
  return `<span class="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold" style="background:var(--surface);color:var(--secondary);border:1px solid var(--border)">${escapeHtml(texto)}</span>`
}

// Card de ejemplo: referencia amable de cómo podés armar tu CV.
export const CV_EJEMPLO: {
  nombre: string
  rubros: Curriculum['rubros']
  ciudad: string
  sobreMi: string
  habilidades: string
  experiencia: string
  disponibilidad: string
  email: string
} = {
  nombre: 'Juan López',
  rubros: ['gastronomia'],
  ciudad: 'Córdoba Capital',
  sobreMi:
    'Soy una persona proactiva, con buena predisposición y ganas de aprender. Busco crecer en gastronomía.',
  habilidades:
    'Cocina regional y pastelería casera. Manejo de caja, atención al cliente y trabajo en equipo en cocina.',
  experiencia:
    'Más de 5 años cocinando para eventos y en un local gastronómico, entre salón y cocina.',
  disponibilidad: 'Lunes a viernes por la mañana. Fines de semana para eventos.',
  email: 'juan.lopez@email.com',
}

function renderCard(opts: {
  id?: string
  nombre: string
  foto: string
  iniciales: string
  fotoPosX?: number
  fotoPosY?: number
  updatedAt?: number | string | null
  rubro: string
  ciudad: string
  sobreMi: string
  habilidades: string
  disponibilidad: string
  whatsapp?: string
  href: string
  ctaLabel: string
  badge?: string
  esEjemplo?: boolean
  ctaId?: string
}): string {
  const fotoValida =
    typeof opts.foto === 'string' && (opts.foto.startsWith('https://') || opts.foto.startsWith('data:image/'))
  const avatarHtml = fotoValida
    ? `<img src="${escapeHtml(opts.foto)}" alt="Foto de ${escapeHtml(opts.nombre)}" loading="lazy" decoding="async" width="72" height="72" class="w-[72px] h-[72px] rounded-full object-cover" style="${estiloEncuadre(normalizarEncuadre(opts.fotoPosX, opts.fotoPosY))}" />`
    : `<div class="w-[72px] h-[72px] rounded-full flex items-center justify-center text-xl font-extrabold" style="background:linear-gradient(135deg,var(--accent),var(--cv-modern-cyan,#06b6d4));color:var(--accent-contrast)">${escapeHtml(opts.iniciales)}</div>`

  const tags = tagsDesdeTexto(opts.habilidades, 3)
  const tagsHtml = tags.length
    ? `<div class="mt-4 flex flex-wrap justify-center gap-1.5">${tags.map(tagHtml).join('')}</div>`
    : ''

  const sobreMi = opts.sobreMi
    ? `<p class="mt-3 text-sm leading-relaxed line-clamp-3" style="color:var(--secondary)">${escapeHtml(opts.sobreMi)}</p>`
    : `<p class="mt-3 text-sm leading-relaxed" style="color:var(--tertiary)">Disponible para nuevas oportunidades.</p>`

  const meta = [
    opts.ciudad
      ? `<span class="inline-flex items-center gap-1.5 text-xs" style="color:var(--tertiary)"><span style="color:var(--accent-text)">${ICONO_PIN}</span>${escapeHtml(opts.ciudad)}</span>`
      : '',
    opts.disponibilidad
      ? `<span class="inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold" style="background:var(--accent-soft);color:var(--accent-text)">${escapeHtml(opts.disponibilidad.length > 34 ? opts.disponibilidad.slice(0, 34) + '…' : opts.disponibilidad)}</span>`
      : '',
  ].filter(Boolean).join('')

  const wa = opts.whatsapp
    ? `<a href="${construirLinkWhatsApp(opts.whatsapp, opts.nombre)}" target="_blank" rel="noopener" class="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer touch-manipulation" style="background:#25d366;color:#ffffff">${ICONO_WA} WhatsApp</a>`
    : ''

  const badge = opts.badge
    ? `<span class="inline-flex items-center text-[10px] font-bold px-2.5 py-1 rounded-full" style="background:var(--accent-soft);color:var(--accent-text);border:1px solid color-mix(in srgb,var(--accent) 18%,transparent)">${escapeHtml(opts.badge)}</span>`
    : ''

  const ejemploBadge = opts.esEjemplo
    ? `<span class="inline-flex items-center text-[10px] uppercase font-bold tracking-wider px-2.5 py-1 rounded-full" style="background:var(--accent-soft);color:var(--accent-text);border:1px solid var(--accent-border)">Ejemplo</span>`
    : ''

  return `
    <div class="group relative overflow-hidden rounded-3xl h-full transition-transform duration-200 hover:-translate-y-1" style="background:radial-gradient(ellipse 80% 50% at 20% 0%, color-mix(in srgb,var(--accent) 10%,transparent), transparent 55%), var(--elevated);border:1px solid var(--border-strong);box-shadow:var(--card-shadow)">
      <div style="height:4px;background:linear-gradient(90deg,var(--accent),var(--cv-modern-cyan,#06b6d4),var(--accent))"></div>
      <div class="p-5 sm:p-6 flex flex-col items-center text-center h-full">
        <div class="w-full flex items-start justify-between gap-2 mb-3 min-h-[28px]">
          <div>${ejemploBadge}</div>
          <div>${badge}</div>
        </div>
        <div class="rounded-full p-[3px]" style="background:linear-gradient(135deg,var(--accent),var(--cv-modern-cyan,#06b6d4));box-shadow:0 10px 28px -12px rgba(0,0,0,0.28)">
          ${avatarHtml}
        </div>
        ${opts.rubro ? `<p class="mt-4 text-[10px] font-bold tracking-[0.16em] uppercase" style="color:var(--accent-text)">${escapeHtml(opts.rubro)}</p>` : ''}
        <h3 class="mt-2 text-lg font-extrabold tracking-tight break-words w-full" style="color:var(--primary)">${escapeHtml(opts.nombre)}</h3>
        ${meta ? `<div class="mt-2 flex flex-wrap items-center justify-center gap-2">${meta}</div>` : ''}
        ${sobreMi}
        ${tagsHtml}
        <div class="mt-auto pt-5 w-full grid grid-cols-1 gap-2">
          <a href="${escapeHtml(opts.href)}" ${opts.ctaId ? `id="${escapeHtml(opts.ctaId)}"` : ''} class="inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer touch-manipulation" style="background:var(--accent);color:var(--accent-contrast)">${escapeHtml(opts.ctaLabel)}</a>
          ${wa}
        </div>
      </div>
    </div>`
}

export function crearCardCurriculum(cur: Curriculum, miUserId: string | null): HTMLDivElement {
  const nombre = cur.nombre || 'Sin nombre'
  const iniciales = calcularIniciales(nombre)
  const esMio = cur.userId === miUserId
  const fotoValida =
    typeof cur.foto === 'string' &&
    (cur.foto.startsWith('https://') || cur.foto.startsWith('data:image/'))

  const card = document.createElement('div')
  card.className = 'reveal h-full'
  card.setAttribute('data-id', cur.id)
  card.innerHTML = renderCard({
    id: cur.id,
    nombre,
    foto: fotoValida ? fotoConVersion(cur.foto as string, cur.updatedAt) : '',
    iniciales,
    fotoPosX: cur.fotoPosX,
    fotoPosY: cur.fotoPosY,
    updatedAt: cur.updatedAt,
    rubro: etiquetaRubro(cur.rubros),
    ciudad: cur.ciudad || '',
    sobreMi: cur.sobreMi || '',
    habilidades: cur.habilidades || '',
    disponibilidad: cur.disponibilidad || '',
    whatsapp: cur.whatsapp || '',
    href: esMio ? '/mi-cv' : `/cv/${cur.id}`,
    ctaLabel: esMio ? 'Gestionar mi CV' : 'Ver perfil',
    badge: esMio ? 'Tu CV' : '',
  })
  return card
}

export function crearCardEjemplo(ctaId: string): HTMLDivElement {
  const card = document.createElement('div')
  card.className = 'reveal h-full'
  card.setAttribute('data-ejemplo', '1')
  card.innerHTML = renderCard({
    nombre: CV_EJEMPLO.nombre,
    foto: '',
    iniciales: 'JL',
    rubro: 'Gastronomía',
    ciudad: CV_EJEMPLO.ciudad,
    sobreMi: CV_EJEMPLO.sobreMi,
    habilidades: CV_EJEMPLO.habilidades,
    disponibilidad: CV_EJEMPLO.disponibilidad,
    whatsapp: '',
    href: '/cv/ejemplo',
    ctaLabel: 'Ver perfil de ejemplo',
    esEjemplo: true,
  })
  // CTA extra para crear CV (mantiene el id esperado por index.astro)
  const wrapper = card.querySelector('.grid')
  if (wrapper) {
    const a = document.createElement('a')
    a.id = ctaId
    a.href = '/login?registro=cv'
    a.className = 'inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl text-xs font-bold transition-all active:scale-[0.98] cursor-pointer touch-manipulation'
    a.style.background = 'var(--surface)'
    a.style.color = 'var(--primary)'
    a.style.border = '1px solid var(--border-strong)'
    a.textContent = 'Crear mi CV'
    wrapper.appendChild(a)
  }
  return card
}
