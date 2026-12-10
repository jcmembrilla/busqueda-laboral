import { normalizarCiudad } from './formatters'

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

function mismaCiudad(a: string, b: string): boolean {
  return normalizarCiudad(a) === normalizarCiudad(b)
}

async function resolverCiudadDetectada(ciudad: string): Promise<string> {
  const ciudadNorm = normalizarCiudad(ciudad)

  // 1) Si ya hay CVs en esa ciudad, usar el nombre exacto guardado (mejor match para el filtro).
  try {
    const res = await fetch('/api/ciudades')
    if (res.ok) {
      const ciudades = (await res.json()) as unknown
      if (Array.isArray(ciudades)) {
        const matchActivo = (ciudades as string[]).find(
          (c) => typeof c === 'string' && mismaCiudad(c, ciudad),
        )
        if (matchActivo) return matchActivo
      }
    }
  } catch {
    // seguimos con fallback
  }

  // 2) Buscar nombre canónico en el catálogo de localidades (formato "Nombre (Provincia)").
  try {
    const res = await fetch(`/api/ciudades?q=${encodeURIComponent(ciudad)}`)
    if (res.ok) {
      const data = (await res.json()) as Array<{ nombre?: string; provincia?: string }>
      if (Array.isArray(data)) {
        const match = data.find(
          (item) => typeof item?.nombre === 'string' && mismaCiudad(item.nombre, ciudadNorm),
        )
        if (match?.nombre) {
          return match.provincia ? `${match.nombre} (${match.provincia})` : match.nombre
        }
        // Si no hay match exacto por nombre, usar el primer resultado razonable.
        const primero = data[0]
        if (primero?.nombre && mismaCiudad(primero.nombre, ciudadNorm)) {
          return primero.provincia ? `${primero.nombre} (${primero.provincia})` : primero.nombre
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

  const ciudadNorm = normalizarCiudad(ciudad)
  const matchDb = ciudadesValidas.find((c) => normalizarCiudad(c) === ciudadNorm)
  if (matchDb) return matchDb

  console.warn(
    `[geolocation] Ciudad "${ciudad}" (normalizada: "${ciudadNorm}") no coincide con ninguna ciudad activa`,
  )
  return null
}

export async function detectarLocalidadDesdeApi(): Promise<string | null> {
  if (typeof navigator === 'undefined') return null

  const coords = await obtenerCoordenadas()
  if (!coords) return null

  const ciudad = await obtenerCiudadPorCoordenadas(coords.latitude, coords.longitude)
  if (!ciudad) return null

  return resolverCiudadDetectada(ciudad)
}

async function obtenerCoordenadas(): Promise<{
  latitude: number
  longitude: number
} | null> {
  try {
    const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
      const timeout = setTimeout(() => {
        reject(new Error('timeout'))
      }, 15000)
      navigator.geolocation.getCurrentPosition(
        (p) => {
          clearTimeout(timeout)
          resolve(p)
        },
        (err) => {
          clearTimeout(timeout)
          reject(err)
        },
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 1800000 },
      )
    })
    return { latitude: pos.coords.latitude, longitude: pos.coords.longitude }
  } catch (err) {
    console.warn('[geolocation] Error al obtener coordenadas:', err)
    return null
  }
}
