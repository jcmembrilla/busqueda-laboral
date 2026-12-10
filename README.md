# Búsqueda Laboral

Aplicación web (PWA) mobile-first para **crear un CV simple**, tenerlo siempre online y compartirlo o imprimirlo.

**Enfoque actual (MVP):** CV del candidato (crear, editar, publicar/ocultar, compartir, descargar PDF) y cartelera pública de CVs.
**Futuro (posibilidad):** publicación de búsquedas laborales por empleadores.

Stack: Astro + TypeScript + Tailwind CSS v4 + Supabase (proyecto propio). Las cuentas y datos de otros proyectos no se importan.

## Requisitos

- Node.js 22.12 o posterior
- pnpm
- Un proyecto Supabase nuevo para esta aplicación

## Desarrollo local

1. Copiá `.env.example` a `.env` y completá la URL y la clave pública de la
   instancia Supabase **nueva**.
2. Ejecutá el SQL de `scripts/migrations/001-empleo-inicial.sql` en el editor
   SQL de ese proyecto.
3. En Supabase Auth, configurá `http://localhost:4321/auth/confirm` como URL de
   redirección permitida. Para recuperar contraseña, permití también
   `http://localhost:4321/auth/actualizar-contrasena`.
4. Instalá dependencias y arrancá:

   ```sh
   pnpm install
   pnpm dev
   ```

La instancia de Supabase de esta app es propia e independiente: no apuntes este proyecto a la base de otro proyecto.

## Rutas

- `/`: cartelera pública de CVs
- `/cv/ejemplo`: ejemplo de CV y plantillas
- `/cv/:id`: CV público
- `/mi-cv`: creación y gestión del CV
- `/login`: registro e inicio de sesión
- `/recuperar`: recuperación de contraseña
- `/api/ciudades`: localidades para el autocompletado
- `/api/reverse-geocode`: localidad desde coordenadas (botón "Ubicación")

## Despliegue

El proyecto está configurado para Cloudflare Pages (`wrangler.jsonc` + adapter
`@astrojs/cloudflare`). Antes de publicar, definí `PUBLIC_SITE_URL`, agregá las
URLs de confirmación y recuperación al allowlist de Supabase Auth y establecé el
dominio final. No reutilices claves del proyecto Supabase de Comercio Local.
Ver `DEPLOY.md` para el paso a paso.

## Calidad

```sh
pnpm typecheck      # astro check
pnpm format         # prettier (configuración en .prettierrc.json)
pnpm build          # build completo para Cloudflare
```

El CI (GitHub Actions) corre typecheck y build en cada push a `main`.
