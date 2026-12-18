import { extraerBaseCiudad, mismaCiudad, normalizarCiudad } from './formatters'

async function obtenerCiudadPorCoordenadas(lat: number, lng: number): Promise<string | null> {
  try {
    const res = await fetch(`/api/reverse-geocode?lat=${lat}&lng=${lng}`)
    if (!res.ok) return null
    const data = (await res.json()) as { ciudad?: string | null }
    return data.ciudad || null
  } catch (err) {
    console.warn('[geolocation] Error al consultar /api/reverse-geocode:', err)
    return null
  }
}

async function obtenerCiudadesActivas(): Promise<string[]> {
  try {
    const res = await fetch('/api/ciudades')
    if (!res.ok) return []
    const ciudades = (await res.json()) as unknown
    if (!Array.isArray(ciudades)) return []
    return (ciudades as unknown[]).filter(
      (c): c is string => typeof c === 'string' && c.trim().length > 0,
    )
  } catch {
    return []
  }
}

function elegirCiudadActiva(ciudadesActivas: string[], ciudad: string): string | null {
  if (ciudadesActivas.length === 0) return null
  const exacta = ciudadesActivas.find((c) => normalizarCiudad(c) === normalizarCiudad(ciudad))
  if (exacta) return exacta
  const base = normalizarCiudad(extraerBaseCiudad(ciudad))
  const porBase = ciudadesActivas.find((c) => normalizarCiudad(extraerBaseCiudad(c)) === base)
  return porBase ?? null
}

async function resolverCiudadDetectada(ciudad: string): Promise<string> {
  const ciudadNorm = normalizarCiudad(ciudad)
  const base = extraerBaseCiudad(ciudadNorm)

  // 1) Si ya hay CVs en esa ciudad, usar el nombre exacto guardado (mejor match para el filtro).
  const activas = await obtenerCiudadesActivas()
  const matchActivo = elegirCiudadActiva(activas, ciudad)
  if (matchActivo) return matchActivo

  // 2) Buscar nombre canónico en el catálogo de localidades (formato "Nombre (Provincia)").
  try {
    const res = await fetch(`/api/ciudades?q=${encodeURIComponent(base || ciudadNorm)}`)
    if (res.ok) {
      const data = (await res.json()) as Array<{ nombre?: string; provincia?: string }>
      if (Array.isArray(data)) {
        const match = data.find(
          (item) => typeof item?.nombre === 'string' && mismaCiudad(item.nombre, ciudadNorm),
        )
        const elegido =
          match ??
          data.find(
            (item) => typeof item?.nombre === 'string' && mismaCiudad(item.nombre, base),
          )
        if (elegido?.nombre) {
          const canonical = elegido.provincia
            ? `${elegido.nombre} (${elegido.provincia})`
            : elegido.nombre
          // Si existe una variante activa con mismo nombre base, preferirla (matchea el filtro exacto).
          return elegirCiudadActiva(activas, canonical) ?? canonical
        }
      }
    }
  } catch {
    // seguimos con fallback
  }

  // 3) Fallback: devolver la localidad detectada tal cual.
  return ciudad.trim()
}

export async function detectarLocalidad(ciudadesValidas: string[]): Promise<string | null> {
  if (typeof navigator === 'undefined') return null

  const coords = await obtenerCoordenadas()
  if (!coords) return null

  const ciudad = await obtenerCiudadPorCoordenadas(coords.latitude, coords.longitude)
  if (!ciudad) return null

  const matchDb = elegirCiudadActiva(ciudadesValidas, ciudad)
  if (matchDb) return matchDb

  console.warn(`[geolocation] Ciudad "${ciudad}" no coincide con ninguna ciudad activa`)
  return null
}

function conTimeout<T>(promesa: Promise<T>, ms: number): Promise<T | null> {
  return Promise.race([
    promesa,
    new Promise<null>((resolve) => {
      window.setTimeout(() => resolve(null), ms)
    }),
  ])
}

export async function detectarLocalidadDesdeApi(): Promise<string | null> {
  if (typeof navigator === 'undefined') return null

  const coords = await obtenerCoordenadas()
  if (!coords) return null

  const ciudad = await obtenerCiudadPorCoordenadas(coords.latitude, coords.longitude)
  if (!ciudad) return null

  return conTimeout(resolverCiudadDetectada(ciudad), 5000)
}

async function obtenerCoordenadas(): Promise<{
  latitude: number
  longitude: number
} | null> {
  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('timeout'))
      }, 7000)
      navigator.geolocation.getCurrentPosition(
        (p) => {
          clearTimeout(timeout)
          resolve(p)
        },
        (err) => {
          clearTimeout(timeout)
          reject(err)
        },
        { enableHighAccuracy: false, timeout: 6000, maximumAge: 300000 },
      )
    })
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude }
  } catch (err) {
    console.warn('[geolocation] Error al obtener coordenadas:', err)
    return null
  }
}
