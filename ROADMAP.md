# Roadmap — Búsqueda Laboral

> Última actualización: 2026-12-17  
> Documento único de seguimiento del proyecto. Reemplaza el antiguo `archi.md` y el historial `.roadmap.md`.

## Cómo usar este archivo

- Marcar tickets completados cambiando `[ ]` por `[x]` (`[~]` en curso, `[!]` bloqueado).
- Agregar notas cortas bajo el ticket cuando haga falta: fecha, decisión o bloqueo.
- No marcar un ticket como hecho sin verificar build/typecheck/flujo afectado.
- Antes de implementar, revisar archivos relacionados y el impacto en Supabase/RLS/PWA.

## Contexto

- **Producto**: PWA mobile-first para crear/compartir CV simple (ver `PRODUCTO.md`).
- **Stack**: Astro 7 (SSR, `output: server`) + TypeScript + Tailwind v4 + Supabase JS + Cloudflare Pages (`@astrojs/cloudflare`, `wrangler.jsonc`).
- **Objetivo MVP**: que una persona cree su CV, lo tenga siempre online, lo publique/oculte, lo comparta y lo descargue/imprima en PDF.
- **Fuera de MVP**: empleadores/ofertas/postulaciones (flujo separado, futuro).

## Referencias

- Producto/alcance: `PRODUCTO.md`
- Setup/conexión Supabase (estado de infra): `conexion-base-de-datos.md`
- Auth (flujo, bugs y plan): `auth-registro.md`
- Esquema DB (referencia): `base-de-datos.md` (fuente ejecutable: `scripts/migrations/001-empleo-inicial.sql`)
- Deploy: `DEPLOY.md`
- Reglas para agentes: `AGENTS.md`

---

## Hecho

### Refactor visual ámbar → índigo (completado)
- T1 Tokens + auth (`global.css`, `confirm`, `actualizar-contrasena`, `recuperar`) con sistema `accent*`.
- T2 Home (`index.astro`): hero, CTAs y ajustes visuales.
- T3 `mi-cv.astro` + `panel.ts`: tabs/inputs/estados/botones a tokens accent (semánticos conservados).
- T4 Render dinámico (`cartelera.ts`, `cv-render.ts`) con tokens accent.
- T5 Exportación PDF (`pdf.ts`) con acento en constantes.
- T6 Verificación: build OK.
- T7 Componentes globales + login (`LogoBrand`, `Header`, `BottomNav`, `CiudadAutocomplete`, `login.astro`).
- T8 Páginas públicas CV (`cv/[id].astro`, `cv/ejemplo.astro`).
- T9 Fix botón “Volver” en home.
- T10 Fix dark mode (tema separado de imports de Supabase en `Layout.astro`).

### CV / UX (2026-12-11)
- CV Moderno “vivo” (azul + cyan): variables scoped `.cv-moderno`, hero con gradiente/anillo, estilo editorial. (`eba9b68`)
- Mi CV: modo demo y ajustes UI. (`261f333`)

### MVP base implementado
- Home mobile-first con hero, CTA y cartelera.
- Login/registro email+contraseña, confirmación, recuperación y actualización de contraseña.
- Gestión CV en `/mi-cv` (crear/editar/ocultar/publicar/eliminar/foto/encuadre/plantillas/PDF/compartir).
- Cartelera pública, filtro por localidad y rubro (multi-rubro).
- Vista pública `/cv/[id]` y ejemplo `/cv/ejemplo`.
- Detección de localidad (Nominatim + catálogo) con fallback suave.
- Base Supabase: tablas `ciudades` y `curriculums`, bucket `cv-fotos`, RLS base (`001-empleo-inicial.sql`).

---

## En curso / brechas principales (MVP)

- Completar setup real en Supabase/Cloudflare + QA end-to-end (ver `conexion-base-de-datos.md`).
- Auth: UI bloqueada por chequeo de sesión al cargar + falta botón Google en login (ver `auth-registro.md`).
- Guardia de auth mayormente cliente; falta protección server-side para rutas privadas.
- Privacidad de contacto del CV: definir qué datos públicos mostrar al publicar.
- Pulido UX mobile del formulario CV.
- QA/performance/accesibilidad del flujo principal.

---

## Fase 0 — Base y decisiones (MVP)

### T00 — Definir alcance MVP y decisiones de producto
- **Estado**: [~] | **Prioridad**: P0 | **Tipo**: Producto
- **Notas**: 2026-12-08 alcance MVP CV definido en `PRODUCTO.md`.
- **Pendiente**: decidir si contacto (WhatsApp/email/dirección) será público al publicar; definir si OAuth Google se expone en UI ahora (sí, recomendado).

### T01 — Auditoría técnica inicial
- **Estado**: [ ] | **Prioridad**: P1 | **Tipo**: Frontend/DB
- Revisar flujos auth end-to-end con Supabase real, RLS/exposición de datos, performance mobile y UX heredada.

## Fase 1 — Auth sólida (mínima para MVP)

### T10 — Protección server-side de rutas privadas
- **Estado**: [ ] | **Prioridad**: P0 | **Tipo**: Auth/Frontend
- Middleware/server guard para `/mi-cv` (y futuras privadas), redirect con `next` interno seguro.

### T11 — Unificar cliente Supabase para SSR/cookies
- **Estado**: [ ] | **Prioridad**: P0 | **Tipo**: Auth/Backend
- Sesión compatible con SSR de Astro/Cloudflare; una sola fuente de verdad.

### T12 — Confirmación de email robusta (PKCE/code)
- **Estado**: [~] | **Prioridad**: P0 | **Tipo**: Auth
- 2026-12-01: manejo de `code`/errores/`next` en `confirm.astro`. Falta QA con Supabase real.

### T13 — Recuperación de contraseña compatible y segura
- **Estado**: [~] | **Prioridad**: P0 | **Tipo**: Auth
- 2026-12-01: flujo actualizado. Falta QA end-to-end.

### T14 — Reenvío de confirmación y mejores estados de login
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: Auth/UI
- 2026-12-01: `reenviarConfirmacion()` y botón en login. Falta pulir casos límite.

### T15 — Redirect post-login y sesión ya iniciada
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: Auth/UX
- 2026-12-01: `sanitizarRedirectInterno()` y `next`. Falta guard server-side.

### T16 — Centralizar validaciones y errores de auth
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: Auth/Frontend
- 2026-12-01: validaciones compartidas en auth. Falta normalizar UI restante.

### T17 — OAuth Google en UI (y decisión sobre otros providers)
- **Estado**: [ ] | **Prioridad**: P1 | **Tipo**: Auth/Producto
- Servicio OAuth ya existe (`iniciarSesionOAuth`), Google habilitado en Supabase; **falta botón/flujo en `/login`**. Facebook/Azure: mantener fuera hasta que se habiliten.

### T18 — Desbloquear UI de login/recuperar (bug de carga)
- **Estado**: [ ] | **Prioridad**: P0 | **Tipo**: Auth/UI
- `login.astro` y `recuperar.astro` hacen `await obtenerSesionActiva()` antes de registrar listeners; con red lenta los botones parecen no responder. Registrar handlers antes y hacer el chequeo de sesión no bloqueante. (Detalle en `auth-registro.md`).

## Fase 2 — UI/UX CV-first (mobile)

### T20 — Diseño unificado de pantallas auth
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: UI/UX
- `AuthShell.astro` y pantallas refactorizadas. Falta QA visual mobile.

### T21 — Mejoras de formulario de login/registro
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: UI/UX
- Hecho: mostrar/ocultar contraseña, validación inline, requisitos. Falta: confirmar contraseña en registro, autocomplete según modo, jerarquía CTA/toggle (ver `auth-registro.md`).

### T22 — Header y navegación con estado de sesión
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: UI/UX/Frontend
- Header muestra Mi CV/Salir y hint local para reducir flicker.

### T23 — Sistema de componentes UI base
- **Estado**: [~] | **Prioridad**: P2 | **Tipo**: UI/UX
- Base auth creada; faltan componentes UI genéricos.

### T24 — Home/landing CV-first (impacto visual)
- **Estado**: [x] | **Prioridad**: P1 | **Tipo**: UI/UX
- 2026-12-08: hero mobile-first con logo, claim, CTA único, blobs CSS, 3 bullets y cartelera como segunda sección.

### T25 — Cartelera simple y útil
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: UI/UX
- Filtro por localidad (principal) + rubro. Pendiente revisar copy/empty states.

## Fase 3 — CV (núcleo del MVP)

### T30 — Modelo de datos CV alineado al código
- **Estado**: [~] | **Prioridad**: P0 | **Tipo**: DB
- Migración 001 y tipos alineados al código. Falta: seed real de `ciudades` y verificación en proyecto real. (Detalle en `conexion-base-de-datos.md`).

### T32 — Privacidad y exposición de datos del CV
- **Estado**: [ ] | **Prioridad**: P0 | **Tipo**: DB/Seguridad/Producto
- Definir qué datos de contacto se exponen al publicar (hoy la fila activa es legible públicamente). Ajustar RLS/vista/queries según decisión.

### T33 — Formulario de CV más fácil
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: UI/UX/Producto
- Barra de completitud, secciones, validación inline, multi-rubro. Falta simplificar más (pasos cortos/autoguardado) sin fricción.

### T34 — Plantillas/formatos de CV
- **Estado**: [x] | **Prioridad**: P1 | **Tipo**: Frontend
- Plantillas clásico/moderno/compacto.

### T35 — PDF e impresión
- **Estado**: [x] | **Prioridad**: P1 | **Tipo**: Frontend
- Exportación PDF implementada (`src/utils/pdf.ts`). Verificar casos reales de contenido largo/foto.

### T36 — Compartir CV
- **Estado**: [x] | **Prioridad**: P1 | **Tipo**: Frontend
- Link público `/cv/[id]` y acción de compartir.

### T37 — Localidad: autocompletado y geodetección
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: Frontend/Backend
- Autocompletado `/api/ciudades`, reverse geocode, detección suave y resolución canónica. Falta seed real de `ciudades` y QA en dispositivo.

## Fase 4 — Calidad MVP

### T40 — QA mobile/desktop del flujo principal
- **Estado**: [ ] | **Prioridad**: P1 | **Tipo**: QA/UI
- Flujo: entrar → login/registro → crear CV → publicar/ocultar → compartir → descargar PDF → ver en cartelera.

### T41 — Accesibilidad básica
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: UI/UX
- Mejoras puntuales; falta revisión completa (focus, labels, contraste, teclado).

### T42 — Performance/PWA
- **Estado**: [ ] | **Prioridad**: P2 | **Tipo**: PWA/Frontend
- LCP/CLS/INP mobile, imágenes, JS cliente, SW sin romper auth.

### T43 — Limpieza de contenido heredado
- **Estado**: [ ] | **Prioridad**: P1 | **Tipo**: Producto/Frontend
- Quitar textos/rutas/elementos heredados que no correspondan al MVP CV.

## Fase 5 — Supabase y despliegue

### T50 — Configuración Supabase real
- **Estado**: [~] | **Prioridad**: P0 | **Tipo**: DevOps/DB
- Hecho (ver `conexion-base-de-datos.md`): proyecto creado, `.env` local, migración 001 ejecutada, tablas/bucket/RLS confirmados, Auth URLs/redirects, Email+Google habilitados, SMTP Resend configurado.
- Falta: seed de `ciudades`, pruebas end-to-end, variables en Cloudflare.

### T51 — Configuración Cloudflare Pages / producción
- **Estado**: [~] | **Prioridad**: P1 | **Tipo**: DevOps
- Hecho en repo: `wrangler.jsonc`, adapter `@astrojs/cloudflare`, `nodejs_compat`, build `pnpm build` / `dist`. (Ver `DEPLOY.md`).
- Falta: conectar repo en dashboard, cargar env vars (incl. `PUBLIC_SITE_URL` final), primer deploy, verificar callbacks auth en dominio final.

### T52 — Checklist de lanzamiento MVP
- **Estado**: [ ] | **Prioridad**: P1 | **Tipo**: QA/DevOps
- Registro/login/reset, crear CV, publicar/ocultar, compartir, PDF, cartelera y geolocalidad funcionando en mobile.

---

## Futuro (posibilidad, NO MVP)

> No iniciar sin redefinir alcance y modelo de datos. Debe ir en flujo separado.

### F10 — Empleadores y búsquedas laborales
- **Estado**: [ ] | **Prioridad**: Futuro
- Cuenta/perfil empleador, publicación de ofertas, contacto con candidatos.

### F11 — Postulaciones / matching
- **Estado**: [ ] | **Prioridad**: Futuro
- Postular con CV y gestión de postulaciones (solo si aporta y se mantiene simple).

### F12 — Onboarding por rol
- **Estado**: [ ] | **Prioridad**: Futuro
- Elegir "busco trabajo" / "busco contratar" cuando exista el flujo de empleadores.

---

## CV / Diseño (backlog fino)

- [ ] Ajuste fino de paleta Moderno (matiz/intensidad azul-cyan).
- [x] Restaurar tildes/acentos en `src/utils/cv-render.ts`.
- [x] Composición Moderno en desktop: dos columnas en `md+`.
- [ ] Definir si mostrar rubro/título buscado en el CV visible.
- [ ] Coherencia Clásico/Compacto: decidir si reciben toques de color o se mantienen sobrios.
- [x] Pulir `src/pages/cv/ejemplo.astro` (copy/mojibake). Pendiente revisión visual manual.
- [ ] Formato de impresión/PDF “bonito” (pospuesto).
- [ ] Evaluar mejoras de compartir/OG.
- [ ] Revisar residuos de encoding/mojibake en otros archivos visibles.
- [ ] Documentar sistema de temas de CV si se amplía.

## Notas

- Cambiar paleta global: `src/styles/global.css` (`:root`/`.light` y `@theme inline`) y revisar `theme.ts`, `Layout.astro`, `manifest.json`, `pdf.ts`.
- Semántica: verde/rojo reservados para éxito/error; WhatsApp mantiene verde de marca.

## Registro de cambios

| Fecha | Cambio | Autor |
|---|---|---|
| 2026-12-01 | Creación inicial del plan y tickets. | OpenCode |
| 2026-12-01 | Avances auth/UI mock. | OpenCode |
| 2026-12-08 | MVP enfocado en CV; empleadores/ofertas a Futuro. Docs alineados. | OpenCode |
| 2026-12-17 | Fusión `archi.md` → `ROADMAP.md` (fuente única); corrección stack a Cloudflare; estado T50/T51 actualizado; agregado T18. | OpenCode |
