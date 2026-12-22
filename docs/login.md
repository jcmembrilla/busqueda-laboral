# Login / Cuenta — Documentación y tickets

Estado: en progreso.  
Última actualización: 2026-04-07.

## Resumen

Objetivo: llevar el login/cuenta a nivel producto completo (seguro, claro, recuperable y mantenible).

**Regla de cuenta (confirmada por diseño actual):** 1 cuenta por email.
- El código normaliza email (`trim + lower`) y usa Supabase Auth (`signUp` / `signInWithPassword`).
- La unicidad real la garantiza Supabase Auth.
- El sistema traduce duplicados como “Este correo electrónico ya está registrado”.

**Matices a definir en Supabase (Fase 0):**
- Vinculación de identidad cuando el mismo email usa Google y contraseña.
- Política anti-enumeración (si signup/reset/reenvío deben revelar o no existencia del email).
- Requisito de email confirmado antes de permitir uso.
- Redirect URLs / Site URL / plantillas de email.

## Leyenda

- `[x]` Hecho
- `[~]` En progreso
- `[ ]` Pendiente
- `[!]` Bloqueado / requiere decisión o config externa

## Fase 0 — Decisiones y configuración (externo)

- [!] **AUTH-001** Definir política de vinculación Google + email/contraseña para el mismo correo (Supabase Auth).  
  Criterio: no se generan cuentas duplicadas/confusas; el usuario recibe mensaje accionable.
- [!] **AUTH-002** Definir política anti-enumeración (signup/reset/resend).  
  Criterio: mensajes coherentes y seguros.
- [!] **AUTH-003** Confirmar requisito de email verificado para acceder a funciones sensibles.  
  Criterio: regla documentada y aplicada.
- [!] **AUTH-004** Revisar Supabase URL Configuration (Site URL + Redirect URLs prod/preview/local) y plantillas de email.  
  Criterio: confirmación/reset llegan y vuelven al dominio correcto.
- [!] **AUTH-005** Definir política de contraseña final (longitud máx., complejidad, contraseñas comprometidas).  
  Criterio: política única en UI y servicio.
- [!] **AUTH-006** Definir política legal/borrado de datos (CV, foto storage, cuenta).  
  Criterio: flujo de baja documentado.

## Fase 1 — Núcleo auth endurecido (código)

- [x] **AUTH-010** Normalización de email (`trim + lowercase`) en registro/login/reenvío. (Ya existía)
- [x] **AUTH-011** Validación de email y contraseña en servicio + UI. (Ya existía; se endurece)
- [x] **AUTH-012** Confirmación de contraseña al registrarse (UI + validación).  
  Archivos: `src/pages/login.astro`. Criterio: no permite registrar si no coinciden.
- [x] **AUTH-013** Límite máximo de contraseña (128 chars) y validación consistente.  
  Archivos: `src/services/auth.service.ts`, `src/pages/login.astro`, `src/pages/auth/actualizar-contrasena.astro`.
- [x] **AUTH-014** Cooldown de reenvío de confirmación (60s) para evitar spam de clicks.  
  Archivos: `src/pages/login.astro`.
- [x] **AUTH-015** Mensajes de error de auth traducidos (credenciales, duplicado, rate limit, link inválido). (Ya existía; ampliar si aparecen casos)
- [x] **AUTH-016** Anti-enumeración en signup/reset/reenvío (copy neutro; signup ya-registrado se trata como confirmación pendiente).  
  Archivos: `login.astro`, `recuperar.astro`, `auth.service.ts`.
- [ ] **AUTH-017** Captcha/protección anti-bot en signup/login/recuperar (Cloudflare Turnstile o equivalente).  
  Requiere: clave/config. Archivos: páginas auth + servicio/endpoint.
- [x] **AUTH-018** Manejar errores comunes de OAuth/linking (identidad ya vinculada, proveedor deshabilitado, signup deshabilitado).  
  Archivos: `src/services/error.service.ts`. (Falta mensaje UX específico por proveedor si ocurre conflicto real de cuentas.)
- [~] **AUTH-019** Estado “email no confirmado” más guiado (reenvío + cooldown + ayuda).  
  Hecho: reenvío + cooldown 60s. Falta: copy de ayuda más detallado.
- [ ] **AUTH-020** Prueba manual/e2e del flujo: registro → confirmación → login → logout.

## Fase 2 — Cuenta / seguridad

- [x] **AUTH-030** Página de Cuenta (`/cuenta`) protegida (client-side): email, cambio de contraseña, cerrar sesión, links legales.  
  Archivos: `src/pages/cuenta.astro`, enlace desde `src/pages/mi-cv.astro`.
- [x] **AUTH-031** Cambiar contraseña estando logueado (verifica contraseña actual por reautenticación y luego `updateUser`).  
  Archivos: `src/services/auth.service.ts`, `src/pages/cuenta.astro`.
- [x] **AUTH-032** Cambiar email con confirmación al nuevo correo (solicitud desde `/cuenta`).  
  Archivos: `src/services/auth.service.ts`, `src/pages/cuenta.astro`.
- [x] **AUTH-033** Cerrar sesión global visible (botón Salir en Header cuando hay sesión) + logout en Mi CV.  
  Archivos: `src/components/Header.astro`, `src/scripts/mi-cv/panel.ts`.
- [ ] **AUTH-034** Cerrar sesión en otros dispositivos (según soporte/estrategia).
- [x] **AUTH-035** Eliminar cuenta (confirmación fuerte + endpoint server-side que borra CV/foto/storage + usuario Auth).  
  Archivos: `src/pages/cuenta.astro`, `src/pages/api/cuenta/eliminar.ts`, `src/services/auth.service.ts`.  
  **Requiere config:** `SUPABASE_SERVICE_ROLE_KEY` en entorno servidor (no exponer al cliente).
- [ ] **AUTH-036** Vincular/desvincular Google sin dejar cuenta sin acceso.

## Fase 3 — Protección de rutas y sesión

- [ ] **AUTH-040** Guardia server-side/middleware para rutas privadas (`/mi-cv`, `/cuenta`, `/empleador/*` si aplica).  
  Nota: requiere integrar auth SSR/cookies con Supabase; hoy no hay middleware.
- [x] **AUTH-041** Guardia cliente en Mi CV (redirige a login si no hay sesión). (Ya existía)
- [ ] **AUTH-042** Manejo global de sesión expirada (401/refresh fallido) con mensaje y redirect.
- [ ] **AUTH-043** Evitar flash de contenido privado en SSR (redirect server-side).
- [ ] **AUTH-044** Post-login por estado (tiene CV / rol / onboarding).

## Fase 4 — Legal, onboarding y confianza

- [x] **AUTH-050** Páginas base de Términos y Privacidad + enlaces desde login.  
  Archivos: `src/pages/terminos.astro`, `src/pages/privacidad.astro`, `src/pages/login.astro`. (Contenido placeholder a revisar legalmente)
- [ ] **AUTH-051** Checkbox de aceptación de términos en registro (evidencia fecha/versión).  
  Requiere: decisión legal.
- [~] **AUTH-052** Persistir rol/onboarding en DB/perfil (no solo `localStorage`).  
  Hecho: onboarding intenta upsert en `profiles` si hay sesión (fallback localStorage).  
  Falta: ejecutar migración `20260407_create_profiles.sql` y usar perfil como fuente principal.
- [ ] **AUTH-053** UX de estados auth: confirmado, link vencido, cuenta existente, Google vinculado.
- [ ] **AUTH-054** Revisión de accesibilidad (foco, labels, aria-live, teclado, contraste).

## Fase 5 — Datos, observabilidad y pruebas

- [ ] **AUTH-060** Tabla `profiles` (rol, onboarding, aceptación legal) + RLS. Requiere migración.
- [ ] **AUTH-061** Auditoría mínima de eventos auth sin PII sensible.
- [ ] **AUTH-062** Monitoreo de fallos/rate limit auth.
- [ ] **AUTH-063** Tests unitarios (validadores/sanitización/errores).
- [ ] **AUTH-064** Tests e2e de flujos auth críticos.

## Cambios aplicados en esta iteración

- [x] Creada esta documentación de tickets.
- [x] AUTH-012: confirmación de contraseña en registro.
- [x] AUTH-013: límite máximo de contraseña (128).
- [x] AUTH-014: cooldown de reenvío de confirmación.
- [x] AUTH-050: páginas base de Términos/Privacidad y links en login.
- [x] AUTH-016: anti-enumeración (signup/reset/reenvío con copy neutro).
- [x] AUTH-018 (parcial): mapeo de errores de OAuth/linking/proveedor en `error.service.ts`.
- [x] AUTH-019 (parcial): cooldown de reenvío ya aplicado.
- [x] AUTH-030: página `/cuenta` (email, cambio de contraseña, logout, links legales).
- [x] AUTH-031: cambio de contraseña logueado con verificación de contraseña actual.
- [x] AUTH-032: cambio de email con confirmación.
- [x] AUTH-033: cierre de sesión global en Header.
- [x] AUTH-035: eliminación de cuenta (endpoint server-side; requiere `SUPABASE_SERVICE_ROLE_KEY`).
- [x] Fix Google OAuth: usar `data.url` y mostrar error si falta URL de redirección.
- [x] AUTH-003 (parcial): Mi CV bloquea administración si el email no está confirmado y permite reenviar confirmación.
- [x] AUTH-052 (parcial): onboarding persiste rol en localStorage y intenta upsert en `profiles` (si existe tabla). Migración borrador: `supabase/migrations/20260407_create_profiles.sql` (NO ejecutada).
- [x] Header: acceso a `/cuenta` cuando hay sesión.

## Notas técnicas

- Auth actual: Supabase Auth desde cliente (`src/utils/supabase.ts`), sin SSR auth cookies.
- Rutas auth: `/login`, `/recuperar`, `/auth/confirm`, `/auth/actualizar-contrasena`, `/onboarding`.
- No ejecutar migraciones sin confirmación explícita.
- No exponer claves service_role en cliente.
