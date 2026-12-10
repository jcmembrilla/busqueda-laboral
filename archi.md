# Arquitectura y plan de trabajo — Búsqueda Laboral

Documento vivo para planificar, ejecutar y marcar el avance del producto.

## Cómo usar este archivo

- Marcar tickets completados cambiando `[ ]` por `[x]`.
- Agregar notas cortas bajo el ticket cuando haga falta: fecha, decisión o bloqueo.
- No marcar un ticket como hecho sin verificar build/typecheck/flujo afectado.
- Antes de implementar cada ticket, revisar archivos relacionados y el impacto en Supabase/RLS/PWA.

## Estado

- **Fecha de creación**: 2026-12-01
- **Actualizado**: 2026-12-08 (enfoque MVP alineado)
- **Stack**: Astro 7 SSR + Netlify adapter, TypeScript, Tailwind CSS v4, Supabase JS, PWA.
- **Objetivo actual (MVP)**: app mobile-first, simple y moderna para que cualquier persona cree su CV, lo tenga siempre online, lo publique/oculte, lo comparta y lo descargue/imprima en PDF.

## Alcance

### MVP (ahora)
- Crear/editar CV fácil (mobile-first, pocos pasos, lenguaje simple).
- Publicar/ocultar CV en cartelera.
- Compartir CV por link.
- Descargar/imprimir CV en PDF.
- Plantillas/formatos de CV.
- Búsqueda/cartelera por localidad (filtro principal) y rubro.
- Auth básico para gestionar el propio CV.

### Futuro (posibilidad, no implementar ahora)
- Cuentas de empleadores y publicación de búsquedas laborales/ofertas.
- Postulaciones y panel empleador.
- Mensajería/matching.

> Criterio: cualquier feature nueva no debe complicar el flujo principal "crear mi CV".

## Contexto actual (resumen)

### Implementado
- Home mobile-first con hero, CTA y cartelera.
- Login/registro email+contraseña, confirmación, recuperación y actualización de contraseña.
- Gestión de CV propio en `/mi-cv` (crear, editar, ocultar/publicar, eliminar, foto, encuadre, plantillas, PDF, compartir).
- Cartelera pública de CVs, filtro por localidad y rubro (multi-rubro en CV).
- Vista pública `/cv/[id]` y ejemplo `/cv/ejemplo`.
- Detección de localidad (Nominatim + resolución contra catálogo/ciudades) con fallback suave.
- Supabase base: tablas `ciudades` y `curriculums`, bucket `cv-fotos`, RLS básica (ver `scripts/migrations/001-empleo-inicial.sql`).

### Brechas principales (MVP)
- Configurar proyecto Supabase real + ejecutar migración 001 + seed de `ciudades`.
- Auth con guardia principalmente cliente; falta protección server-side para rutas privadas.
- Callbacks auth a validar end-to-end con Supabase real (PKCE/code).
- Privacidad de contacto del CV: definir qué datos públicos mostrar.
- Pulido UX mobile del formulario CV (más simple, menos fricción).
- QA/performance/accesibilidad del flujo principal.

## Leyenda

- **Prioridad**: P0 crítico, P1 alto, P2 medio, P3 bajo.
- **Estado**: `[ ]` pendiente, `[~]` en curso, `[x]` hecho, `[!]` bloqueado.
- **Tipo**: Auth, DB, UI/UX, Frontend, Backend/API, PWA, DevOps, Producto.

---

## Fase 0 — Base y decisiones (MVP)

### T00 — Definir alcance MVP y decisiones de producto
- **Estado**: [~]
- **Prioridad**: P0
- **Tipo**: Producto
- **Alcance**:
  - MVP enfocado en CV (definido).
  - Empleadores/ofertas: posibilidad futura (no ahora).
  - Definir si contacto del CV (WhatsApp/email/dirección) será público al publicar.
  - Definir método de auth mínimo (email/password; OAuth solo si aporta y no complica).
- **Criterios de aceptación**:
  - Decisiones documentadas.
  - Impacto en DB/RLS/UI identificado.
- **Nota**: 2026-12-08 - Alcance MVP CV definido y documentado en `PRODUCTO.md`.

### T01 — Auditoría técnica inicial
- **Estado**: [ ]
- **Prioridad**: P1
- **Tipo**: Frontend/DB
- **Alcance**:
  - Revisar flujos auth end-to-end con Supabase real.
  - Revisar RLS y exposición de datos públicos del CV.
  - Revisar performance mobile inicial.
  - Identificar componentes/UX heredados que no sirven al MVP.
- **Criterios de aceptación**:
  - Lista de hallazgos priorizada.

---

## Fase 1 — Auth sólida (mínima para MVP)

### T10 — Protección server-side de rutas privadas
- **Estado**: [ ]
- **Prioridad**: P0
- **Tipo**: Auth/Frontend
- **Descripción**: Evitar depender solo de guards cliente para rutas privadas.
- **Alcance**: middleware/server guard para `/mi-cv` (y futuras privadas), redirect con `next` interno seguro.

### T11 — Unificar cliente Supabase para SSR/cookies
- **Estado**: [ ]
- **Prioridad**: P0
- **Tipo**: Auth/Backend
- **Descripción**: Sesión compatible con SSR de Astro/Netlify; una sola fuente de verdad.

### T12 — Confirmación de email robusta (PKCE/code)
- **Estado**: [~]
- **Prioridad**: P0
- **Tipo**: Auth
- **Nota**: 2026-12-01 - Manejo de `code`/errores/`next` en `confirm.astro`. Falta QA con Supabase real.

### T13 — Recuperación de contraseña compatible y segura
- **Estado**: [~]
- **Prioridad**: P0
- **Tipo**: Auth
- **Nota**: 2026-12-01 - Flujo actualizado (code/validación compartida/next). Falta QA end-to-end.

### T14 — Reenvío de confirmación y mejores estados de login
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: Auth/UI
- **Nota**: 2026-12-01 - `reenviarConfirmacion()` y botón en login. Falta pulir casos límite.

### T15 — Redirect post-login y sesión ya iniciada
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: Auth/UX
- **Nota**: 2026-12-01 - `sanitizarRedirectInterno()` y `next` en auth. Falta guard server-side.

### T16 — Centralizar validaciones y errores de auth
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: Auth/Frontend
- **Nota**: 2026-12-01 - Validaciones compartidas en auth. Falta normalizar UI restante.

### T17 — OAuth (decidir e implementar o retirar)
- **Estado**: [ ]
- **Prioridad**: P3
- **Tipo**: Auth/Producto
- **Descripción**: Solo si simplifica el acceso. Si no, retirar código muerto para no dejar funcionalidad a medias.

---

## Fase 2 — UI/UX CV-first (mobile)

### T20 — Diseño unificado de pantallas auth
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: UI/UX
- **Nota**: 2026-12-01 - `AuthShell.astro` y pantallas auth refactorizadas. Falta QA visual mobile.

### T21 — Mejoras de formulario de login/registro
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: UI/UX
- **Nota**: 2026-12-01 - Mostrar/ocultar contraseña, validación inline, requisitos. Falta consolidar patrón.

### T22 — Header y navegación con estado de sesión
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: UI/UX/Frontend
- **Nota**: 2026-12-01 - Header muestra Mi CV/Salir y hint local para reducir flicker.

### T23 — Sistema de componentes UI base
- **Estado**: [~]
- **Prioridad**: P2
- **Tipo**: UI/UX
- **Nota**: 2026-12-01 - Base auth creada; faltan componentes UI genéricos.

### T24 — Home/landing CV-first (impacto visual)
- **Estado**: [x]
- **Prioridad**: P1
- **Tipo**: UI/UX
- **Nota**: 2026-12-08 - Hero mobile-first con logo, claim, CTA único, blobs CSS sutiles (sin JS pesado), 3 bullets y cartelera como segunda sección.

### T25 — Cartelera simple y útil
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: UI/UX
- **Nota**: 2026-12-08 - Filtro por localidad (principal) + rubro renombrado. Pendiente revisar copy/empty states para el enfoque CV.

---

## Fase 3 — CV (núcleo del MVP)

### T30 — Modelo de datos CV alineado al código
- **Estado**: [~]
- **Prioridad**: P0
- **Tipo**: DB
- **Descripción**: Mantener DB alineada al código real.
- **Alcance**:
  - Usar `scripts/migrations/001-empleo-inicial.sql` como base.
  - Confirmar campos usados por el código (incluye rubros múltiples en `rubro` como texto, foto_pos, formato).
  - Documentar decisiones en `arquitectura_de_base_de_datos.md`.
- **Nota**: 2026-12-08 - Migración 001 existe y coincide con el código; falta ejecutarla en proyecto Supabase real + seed de ciudades.

### T32 — Privacidad y exposición de datos del CV
- **Estado**: [ ]
- **Prioridad**: P0
- **Tipo**: DB/Seguridad/Producto
- **Descripción**: Definir qué datos del CV publicado son públicos.
- **Alcance**:
  - Decidir visibilidad de WhatsApp/email/dirección.
  - Ajustar RLS/vista/queries según decisión.
  - No exponer datos sensibles sin decisión explícita.

### T33 — Formulario de CV más fácil
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: UI/UX/Producto
- **Nota**: 2026-12-02/08 - Barra de completitud, secciones, validación inline básica, multi-rubro. Falta simplificar aún más (pasos cortos/autoguardado) sin agregar fricción.

### T34 — Plantillas/formatos de CV
- **Estado**: [x]
- **Prioridad**: P1
- **Tipo**: Frontend
- **Nota**: Plantillas existentes (clásico/moderno/compacto) y selección en editor/ejemplo.

### T35 — PDF e impresión
- **Estado**: [x]
- **Prioridad**: P1
- **Tipo**: Frontend
- **Nota**: Exportación PDF implementada (`src/utils/pdf.ts`). Verificar casos reales de contenido largo/foto.

### T36 — Compartir CV
- **Estado**: [x]
- **Prioridad**: P1
- **Tipo**: Frontend
- **Nota**: Link público `/cv/[id]` y acción de compartir.

### T37 — Localidad: autocompletado y geodetección
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: Frontend/Backend
- **Nota**: 2026-12-08 - Autocompletado `/api/ciudades`, reverse geocode, detección suave en primer ingreso y resolución de nombre canónico. Falta seed real de `ciudades` y QA en dispositivo.

---

## Fase 4 — Calidad MVP

### T40 — QA mobile/desktop del flujo principal
- **Estado**: [ ]
- **Prioridad**: P1
- **Tipo**: QA/UI
- **Flujo**: entrar → crear cuenta/login → crear CV → publicar/ocultar → compartir → descargar PDF → ver en cartelera.

### T41 — Accesibilidad básica
- **Estado**: [~]
- **Prioridad**: P1
- **Tipo**: UI/UX
- **Nota**: mejoras puntuales hechas; falta revisión completa (focus, labels, contraste, teclado).

### T42 — Performance/PWA
- **Estado**: [ ]
- **Prioridad**: P2
- **Tipo**: PWA/Frontend
- **Alcance**: LCP/CLS/INP mobile, imágenes, JS cliente, SW sin romper auth.

### T43 — Limpieza de contenido heredado
- **Estado**: [ ]
- **Prioridad**: P1
- **Tipo**: Producto/Frontend
- **Descripción**: Quitar textos/rutas/elementos heredados que no correspondan al MVP CV.

---

## Fase 5 — Supabase y despliegue

### T50 — Configuración Supabase real
- **Estado**: [ ]
- **Prioridad**: P0
- **Tipo**: DevOps/DB
- **Alcance**:
  - Crear proyecto Supabase.
  - Ejecutar `001-empleo-inicial.sql`.
  - Seed de `ciudades`.
  - Configurar Auth URLs (confirm/recovery) local y prod.
  - Cargar env vars (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_SITE_URL`).

### T51 — Configuración Netlify/producción
- **Estado**: [ ]
- **Prioridad**: P1
- **Tipo**: DevOps
- **Alcance**: verificar deploy SSR, env vars, redirects/auth callbacks.

### T52 — Checklist de lanzamiento MVP
- **Estado**: [ ]
- **Prioridad**: P1
- **Tipo**: QA/DevOps
- **Criterios**: registro/login/reset, crear CV, publicar/ocultar, compartir, PDF, cartelera y geolocalidad funcionando en mobile.

---

## Futuro (posibilidad, NO MVP)

> No iniciar sin redefinir alcance y modelo de datos. Debe ir en flujo separado.

### F10 — Empleadores y búsquedas laborales
- **Estado**: [ ]
- **Prioridad**: Futuro
- **Idea**: cuenta/perfil empleador, publicación de búsquedas/ofertas, contacto con candidatos.

### F11 — Postulaciones / matching
- **Estado**: [ ]
- **Prioridad**: Futuro
- **Idea**: postular con CV y gestión de postulaciones (solo si aporta y se mantiene simple).

### F12 — Onboarding por rol
- **Estado**: [ ]
- **Prioridad**: Futuro
- **Idea**: elegir "busco trabajo" / "busco contratar" cuando exista el flujo de empleadores.

---

## Registro de cambios

| Fecha | Cambio | Autor |
|---|---|---|
| 2026-12-01 | Creación inicial del plan y desglose en tickets. | OpenCode |
| 2026-12-01 | Avances auth/UI mock (ver historial previo). | OpenCode |
| 2026-12-08 | Replanificación: MVP enfocado en CV; empleadores/ofertas movidos a Futuro. Docs alineados. | OpenCode |
