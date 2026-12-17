# Auth y registro (login / cuenta) — Cómo funciona y plan

> Última actualización: 2026-12-17  
> Documento de referencia del flujo de autenticación/registro.  
> Estado de infra/setup: [`conexion-base-de-datos.md`](./conexion-base-de-datos.md). Seguimiento: [`ROADMAP.md`](./ROADMAP.md) (T10–T18, T20–T21).

## Objetivo

Permitir que una persona:
- cree una cuenta,
- inicie sesión,
- recupere su contraseña,
- mantenga su sesión para gestionar su CV.

**Métodos habilitados (objetivo actual):** Email + contraseña y Google.
**A futuro:** otros proveedores (Facebook/Azure ya están contemplados en código, no habilitados).

## Archivos involucrados

- UI / páginas:
  - `src/pages/login.astro` (login + registro en una sola pantalla)
  - `src/pages/recuperar.astro` (solicita email de recuperación)
  - `src/pages/auth/confirm.astro` (confirma cuenta / callback OAuth)
  - `src/pages/auth/actualizar-contrasena.astro` (define nueva contraseña)
  - `src/components/auth/AuthShell.astro` (layout común de auth)
- Lógica:
  - `src/services/auth.service.ts` (acciones de auth, validaciones, redirect seguro)
  - `src/services/error.service.ts` (traducción de errores)
  - `src/utils/supabase.ts` (cliente Supabase singleton)
- Configuración:
  - `.env` (local, no commitear): `PUBLIC_SUPABASE_URL`, `PUBLIC_SUPABASE_ANON_KEY`, `PUBLIC_SITE_URL`
  - Supabase Auth (dashboard): URL Configuration, Providers, SMTP.

## Cómo funciona hoy

### 1) Login / Registro por email (`/login`)
- La misma pantalla alterna entre modo **ingresar** y modo **registrarme** (estado `isRegister` en el script).
- Campos: email + contraseña.
- Validación en cliente:
  - email requerido y con formato válido.
  - contraseña requerida; en registro exige >= 8 chars, al menos 1 letra y 1 número.
- Submit:
  - registro: `registrarCuenta(email, password, next)` (`supabase.auth.signUp`) con `emailRedirectTo` a `/auth/confirm?next=...`.
  - login: `iniciarSesion(email, password)` (`supabase.auth.signInWithPassword`).
- Si el registro requiere confirmación (`data.session` null): muestra mensaje y botón “Reenviar correo de confirmación”.
- Si hay sesión OK: redirige a `next` (sanitizado por `sanitizarRedirectInterno`, default `/mi-cv`).

### 2) Confirmación de cuenta / callback (`/auth/confirm`)
- Lee `code` (PKCE) o errores desde query/hash.
- Si hay `code`: `supabase.auth.exchangeCodeForSession(code)`.
- Luego `supabase.auth.getSession()`; si hay sesión válida marca hint de sesión y redirige a `next`.
- Si falla: muestra error y link a `/login?next=...`.

### 3) Recuperación de contraseña (`/recuperar`)
- Pide email y envía `supabase.auth.resetPasswordForEmail(email, { redirectTo: /auth/actualizar-contrasena?next=... })`.
- Muestra estado de éxito (“Revisá tu correo”).

### 4) Actualizar contraseña (`/auth/actualizar-contrasena`)
- Acepta `code` (PKCE) o `access_token` + `refresh_token` (hash).
- Establece sesión (`exchangeCodeForSession` o `setSession`).
- Valida contraseña nueva + confirmación.
- Llama `supabase.auth.updateUser({ password })`.

### 5) Google OAuth (código listo, UI pendiente en login)
- Servicio disponible: `iniciarSesionOAuth('google', next)` en `auth.service.ts`.
- Redirige a Supabase OAuth con `redirectTo` a `/auth/confirm?next=...`.
- La pantalla `/login` **todavía no muestra botón de Google** (gap actual).

### 6) Sesión
- Sesión real: manejada por Supabase (`supabase-js`, storage del navegador).
- `obtenerSesionActiva()` usa `supabase.auth.getUser()`.
- Hint local `bl_auth_hint` en `localStorage` (solo UI/optimización, no fuente de verdad).
- `Layout.astro` escucha `onAuthStateChange` y recarga en `SIGNED_OUT`.

## Estado de configuración (Supabase)

> Fuente única de estado de setup/infra: [`conexion-base-de-datos.md`](./conexion-base-de-datos.md).  
> No duplicar checks acá; actualizar solo en ese archivo.

## Problemas detectados (análisis UI/funcional)

### P0 — Botones “no responden bien” (causa probable)
En `src/pages/login.astro` el script hace:

```js
const sesion = await obtenerSesionActiva().catch(() => null) // await top-level
if (sesion) window.location.replace(next)
// ...recién después se registran los addEventListener
```

Esto bloquea la ejecución del módulo hasta que responda Supabase. Mientras tanto no están conectados los handlers de:
- submit (crear cuenta / iniciar sesión),
- toggle (cambiar entre registro/login),
- mostrar/ocultar contraseña,
- reenviar confirmación.

**Mismo patrón en** `src/pages/recuperar.astro`.

### P0 — Falta Google en la UI de login
El servicio soporta Google, pero `/login` no ofrece botón “Continuar con Google”.

### P1 — UX/UI
- El toggle “Ya tengo cuenta / No tengo cuenta” es poco claro (parece texto, confunde acción).
- No hay confirmación de contraseña en registro.
- `autocomplete` de password no se actualiza al cambiar de modo.
- Jerarquía visual mejorable (CTA principal vs acciones secundarias).
- Mensajes/estados podrían unificarse.
- Posicionamiento mobile del shell puede sentirse rígido (centrado vertical fuerte).

## Plan de cambios (a aplicar)

### P0 (funcional, primero)
- [ ] `login.astro`: registrar listeners y pintar modo **antes** del chequeo de sesión; chequeo de sesión no bloqueante.
- [ ] `recuperar.astro`: mismo arreglo (no bloquear UI por `obtenerSesionActiva()`).
- [ ] `login.astro`: agregar botón “Continuar con Google” + estado de carga/error, usando `iniciarSesionOAuth('google', next)`.

### P1 (UX)
- [ ] Reemplazar toggle por copy claro: “¿No tenés cuenta? Crear cuenta” / “¿Ya tenés cuenta? Ingresar”.
- [ ] Agregar campo “Confirmar contraseña” en modo registro + validación de coincidencia.
- [ ] Actualizar `autocomplete` (`current-password` / `new-password`) al cambiar modo.
- [ ] Mantener acciones secundarias usables durante carga.

### P2 (pulido)
- [ ] Ajustar layout/espaciado en `AuthShell` para mobile.
- [ ] Revisar textos/acentos en UI real (evitar artefactos de encoding).
- [ ] Prueba manual completa: email registro/confirmación, login, reset, Google, crear CV.

## Criterio de listo

- Los botones responden inmediatamente al cargar `/login` (incluso con red lenta).
- Se puede iniciar sesión con email y con Google desde la UI.
- Registro muestra validaciones claras y confirmación de correo funciona.
- Recuperación de contraseña funciona end-to-end.
- `pnpm typecheck` y `pnpm build` pasan.
