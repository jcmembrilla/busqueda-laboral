# Despliegue en Cloudflare Pages

El repositorio está configurado para Cloudflare Pages (`wrangler.jsonc`, adapter
`@astrojs/cloudflare`, build con pnpm). Faltan sólo los pasos que requieren tu
cuenta:

## 1. Conectar el repo

1. Entrá a <https://dash.cloudflare.com> y elegí **Workers & Pages → Create → Pages → Connect to Git**.
2. Autorizá GitHub y elegí `jcmembrilla/busqueda-laboral`.
3. Configurá el build:
   - **Build command:** `pnpm build`
   - **Build output directory:** `dist`
   - **Root directory:** *(vacío)*
4. En variables de entorno (paso 2) usá Node 22 si Cloudflare no lo detecta
   automáticamente (variable `NODE_VERSION=22`).

## 2. Variables de entorno

En **Settings → Environment variables** (Production y Preview), agregá:

| Variable                   | Valor                                                    |
| -------------------------- | -------------------------------------------------------- |
| `PUBLIC_SITE_URL`          | la URL final del sitio (ej. `https://xxx.pages.dev`)     |
| `PUBLIC_SUPABASE_URL`      | URL del proyecto Supabase nuevo                          |
| `PUBLIC_SUPABASE_ANON_KEY` | clave `anon` pública de ese proyecto                     |
| `NODE_VERSION`             | `22`                                                     |

> `PUBLIC_SITE_URL` aparece en `robots.txt`, sitemap, OG y los redirects de
> confirmación de email. Actualizala si el dominio cambia.

## 3. Supabase Auth

En el dashboard de Supabase (Auth → URL Configuration):

- **Site URL**: la URL final del sitio.
- **Redirect URLs** (allowlist):
  - `https://<tu-dominio>/auth/confirm`
  - `https://<tu-dominio>/auth/actualizar-contrasena`

## 4. Deploy

- Con "Save and Deploy" Cloudflare hace el primer build. A partir de ahí cada
  push a `main` despliega automáticamente.
- Guardá el dominio resultante y, si es definitivo, dejalo en
  `PUBLIC_SITE_URL` para que `robots.txt` y el sitemap apunten bien.

## Notas

- El adapter SSR usa `nodejs_compat` (definido en `wrangler.jsonc`).
- Si cambiás el nombre del proyecto en Cloudflare, actualizá `name` en
  `wrangler.jsonc` para mantener coherencia.
