# Conexión a base de datos (Supabase) — Hitos

> Última actualización: 2026-12-17  
> Documento de seguimiento (fuente única) para el setup/conexión de Supabase.  
> Flujo/bugs de auth: [`auth-registro.md`](./auth-registro.md). Seguimiento general: [`ROADMAP.md`](./ROADMAP.md).

Marcar cada hito con `[x]` cuando esté completo.

## Estado actual (código)

- [x] Cliente Supabase creado en `src/utils/supabase.ts` (singleton con `@supabase/supabase-js`).
- [x] Variables de entorno definidas por nombre en `.env.example` (`PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_SITE_URL`).
- [x] Servicios de datos implementados:
  - `src/services/auth.service.ts` (registro/login email, OAuth Google/Facebook/Azure, sesión, reset password).
  - `src/services/curriculum.service.ts` (CRUD del CV en tabla `curriculums`).
  - `src/utils/images.ts` (subida/borrado en bucket Storage `cv-fotos`).
- [x] Migración SQL base lista: `scripts/migrations/001-empleo-inicial.sql`.
- [~] Configuración real de entorno / Supabase (en progreso).

> Nota: la conexión en código ya existe. La mayor parte de la configuración en Supabase ya está hecha (ver checklist); falta seed de ciudades, pruebas end-to-end y variables en Cloudflare.

## Hitos de conexión

### 1) Proyecto Supabase
- [x] Crear proyecto en Supabase (propio para esta app).
- [x] Copiar la **Project URL** y la **anon/public key** desde Supabase (Settings > API).

### 2) Variables de entorno (local)
- [x] Completar `.env` (ya existe en el repo local; NO commitear secretos) con estos nombres:

```env
PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
PUBLIC_SUPABASE_ANON_KEY=TU_ANON_PUBLIC_KEY
PUBLIC_SITE_URL=http://localhost:4321
```

- [x] Verificar que `.env` no se suba al repo y que `.env.example` quede solo con placeholders. (`.gitignore` ignora `.env` y `.env.*`)
- [ ] En Cloudflare Pages (cuando se despliegue) cargar las mismas variables (`PUBLIC_SITE_URL` con el dominio final).

### 3) Base de datos (migración)
- [x] Ejecutar `scripts/migrations/001-empleo-inicial.sql` en el SQL Editor de Supabase.
- [x] Confirmar que se crearon:
  - [x] tabla `public.ciudades` (catálogo, lectura pública, índice trigram para búsqueda)
  - [x] tabla `public.curriculums` (1 CV por usuario, RLS por dueño/activo)
  - [x] bucket Storage `cv-fotos` (público, 2MB, jpg/png/webp)
  - [x] políticas RLS de tablas y storage
- [ ] (Recomendado) Cargar/seed de localidades argentinas en `public.ciudades` para que el autocompletado funcione bien.
  - Listo para ejecutar: `scripts/migrations/002-seed-ciudades.sql` (generado desde Georef con `node scripts/generar-seed-ciudades.mjs`, ~3873 localidades). Ejecutarlo en Supabase SQL Editor.

### 4) Autenticación (Supabase Auth)
- [x] En Supabase Auth > URL Configuration, configurar:
  - [x] Site URL local: `http://localhost:4321`
  - [x] Redirect URLs permitidas:
    - `http://localhost:4321/auth/confirm`
    - `http://localhost:4321/auth/actualizar-contrasena`
- [x] Habilitar proveedor **Email** (email + contraseña).
- [x] Habilitar proveedor **Google** (OAuth).
  - [x] Crear credenciales OAuth en Google Cloud y cargar Client ID/Secret en Supabase.
  - [x] Agregar redirect de Supabase en Google (`https://<project-ref>.supabase.co/auth/v1/callback`).
- [ ] Dejar otros proveedores (Facebook/Azure/etc.) para más adelante (el código ya los contempla, pero no se habilitan ahora).

### 5) Emails transaccionales (Resend)
Objetivo: usar **Resend** para los correos de Auth (confirmación de cuenta y recuperación de contraseña).

- [x] Crear cuenta/dominio en Resend y verificar el dominio de envío.
- [x] Generar una API Key en Resend.
- [x] Configurar SMTP de Resend en Supabase (Auth > SMTP / Email settings), usando la API key de Resend como credencial SMTP.
  - Esto se configura en el **dashboard de Supabase** (no en el `.env` de la app).
- [x] Definir remitente (ej. `no-reply@tu-dominio.com`) y nombre del sender.
- [ ] Probar correo de confirmación de registro.
- [ ] Probar correo de recuperación de contraseña.

> Nota: hoy la app no envía emails por código propio; los envía Supabase Auth. Por eso Resend se integra en Supabase Auth (SMTP). Si más adelante se envían emails desde código server-side, ahí sí se agregaría una clave de servidor (no `PUBLIC_`).

### 6) Verificación end-to-end (local)
- [ ] `pnpm install` y `pnpm dev`.
- [ ] La app levanta sin warning `[supabase] Faltan...` en consola.
- [ ] Registro con email: llega correo (Resend) y el enlace confirma (`/auth/confirm`).
- [ ] Login con email funciona.
- [ ] Recuperación de contraseña: llega correo y permite actualizar (`/auth/actualizar-contrasena`).
- [ ] Login con Google funciona y redirige a `/mi-cv`.
- [ ] Crear/guardar CV guarda en `curriculums`.
- [ ] Subir foto guarda en bucket `cv-fotos`.
- [ ] Cartelera pública lista CVs activos.
- [ ] `pnpm typecheck` y `pnpm build` pasan.

## Referencias del proyecto

- Cliente: `src/utils/supabase.ts`
- Auth: `src/services/auth.service.ts`
- Datos CV: `src/services/curriculum.service.ts`
- Storage fotos: `src/utils/images.ts`
- API ciudades: `src/pages/api/ciudades.ts`
- Confirmación auth: `src/pages/auth/confirm.astro`
- Reset password: `src/pages/auth/actualizar-contrasena.astro`, `src/pages/recuperar.astro`
- Migración: `scripts/migrations/001-empleo-inicial.sql`
- Esquema: `arquitectura_de_base_de_datos.md`
- Deploy: `DEPLOY.md`
