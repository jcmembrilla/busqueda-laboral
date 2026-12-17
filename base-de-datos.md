# Arquitectura de base de datos — Búsqueda Laboral

> Última actualización: 2026-12-08  
> Referencia de esquema (fuente ejecutable: `scripts/migrations/001-empleo-inicial.sql`). Setup/estado: [`conexion-base-de-datos.md`](./conexion-base-de-datos.md).

## Estado

Documento alineado al **MVP actual** (CV del candidato). La fuente de verdad del esquema es:

- `scripts/migrations/001-empleo-inicial.sql` (migración base)
- `src/utils/database.types.ts` (tipos usados por el código)

El proyecto usa un **Supabase propio y separado** (Auth, DB, Storage, RLS). No se reutilizan credenciales ni datos de otros proyectos.

> Nota: existió una propuesta anterior (`candidatos` + `contacto_candidatos` separados). **No es el esquema actual**. El código y la migración 001 usan `curriculums`. La separación de contacto queda como mejora futura (ver abajo).

## Enfoque actual (MVP)

Soportar solo el flujo de CV:
- cuenta de usuario (Supabase Auth)
- un CV por usuario
- publicar/ocultar CV
- cartelera pública de CVs activos
- foto de CV
- catálogo de ciudades para autocompletado

**Fuera de alcance por ahora:** empleadores, ofertas/búsquedas laborales, postulaciones, mensajería. (Posibilidad futura, modelado aparte cuando se defina).

## Esquema actual (migración 001)

### `public.curriculums`

Un registro por usuario autenticado (`user_id` UNIQUE). Contiene el CV.

| Campo | Tipo | Nota |
|---|---|---|
| `id` | `uuid` PK | `gen_random_uuid()` |
| `user_id` | `uuid` UNIQUE FK → `auth.users(id)` | dueño; `ON DELETE CASCADE` |
| `nombre` | `text` | obligatorio |
| `ciudad` | `text` | obligatorio para publicar |
| `rubro` | `text` | rubros (el código soporta múltiples valores separados por coma) |
| `sobre_mi` | `text` | presentación breve |
| `habilidades` | `text` | habilidades |
| `experiencia` | `text` | experiencia |
| `disponibilidad` | `text` | disponibilidad |
| `whatsapp` | `text` | contacto |
| `email` | `text` | contacto opcional |
| `direccion` | `text` | opcional |
| `nivel_estudios` | `text` | opcional |
| `idiomas` | `text` | opcional |
| `movilidad` | `text` | opcional |
| `foto` | `text` | URL/ruta pública del objeto en Storage |
| `formato` | `text` | plantilla (`clasico`/`moderno`/`compacto`) |
| `foto_pos_x` / `foto_pos_y` | `double precision` | encuadre de foto (0-100) |
| `activo` | `boolean` | `false` por defecto; controla publicación |
| `created_at` / `updated_at` | `timestamptz` | timestamps |

Índices actuales: `ciudad`, `rubro`, `activo`. (Mejora futura: índice parcial por `activo=true` + `ciudad`).

### `public.ciudades`

Catálogo de localidades para autocompletado (búsqueda typeahead).

| Campo | Tipo | Nota |
|---|---|---|
| `id` | `serial` PK | |
| `nombre` | `text` | nombre de localidad |
| `provincia` | `text` | provincia |
| `lat` / `lng` | `double precision` | opcional (futuro) |
| `created_at` | `timestamptz` | |

Índices: `nombre` + trigram GIN (`pg_trgm`) para `ilike '%q%'`.
RLS: lectura pública (`SELECT` para todos). Requiere **seed de localidades argentinas** para que el autocompletado funcione desde el inicio.

### Storage: bucket `cv-fotos`

- Bucket público `cv-fotos` (2MB, `image/jpeg|png|webp`).
- Rutas por usuario (`<user_id>/...`).
- Políticas: lectura pública; insert/update/delete solo dueño de su carpeta.

## RLS (actual)

- `curriculums`: SELECT si `activo = true` OR `auth.uid() = user_id`; INSERT/UPDATE/DELETE solo dueño.
- `ciudades`: SELECT público.
- `storage.objects` (`cv-fotos`): SELECT público; escritura/actualización/borrado solo dueño de su carpeta.

## Decisiones y mejoras recomendadas (sin romper MVP)

- **Privacidad de contacto:** hoy la fila activa es legible públicamente (incluye contacto). Para el MVP es coherente mostrar contacto del CV publicado; si se quiere más control, mover contacto a tabla separada o exponer vista pública con columnas explícitas. Decisión de producto pendiente.
- **`updated_at`:** el código lo actualiza; opcional agregar trigger en DB.
- **Validación de publicación:** definir campos mínimos para pasar a `activo=true` (nombre, ciudad, contacto) y reforzar en servidor/DB.
- **Catálogo de rubros:** hoy `text` (flexible). Mantener así mientras la lista evoluciona.
- **Seed de ciudades:** importar localidades AR (ej. Georef/datos.gob.ar) en `public.ciudades`.

## Extensión futura (posibilidad, no MVP)

Si se incorpora la parte de empleadores/búsquedas laborales, modelar en tablas separadas (no mezclar con `curriculums`):

- `employer_profiles` / `companies` (perfil empleador, dueño = `auth.uid()`)
- `job_posts` (búsquedas/ofertas publicadas por empleador)
- `applications` (postulación de candidato a oferta) — solo si se decide ese flujo

Cada tabla nueva con RLS propia. No implementar hasta definir alcance y consentimiento de datos.

## Flujos de datos (MVP)

1. El usuario se registra con Supabase Auth.
2. Crea/edita su `curriculum` (inactivo por defecto).
3. Sube foto a `cv-fotos` (opcional).
4. Publica (`activo=true`) → aparece en cartelera pública.
5. Puede ocultar, editar, compartir link, descargar PDF o eliminar su CV.
6. Eliminar CV borra la fila y la foto asociada.
