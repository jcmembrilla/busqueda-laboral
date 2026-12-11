# Roadmap — Búsqueda Laboral

Documento único de seguimiento del proyecto. Aquí se marca qué está hecho y qué sigue.

## Contexto rápido
- Producto: PWA mobile-first para crear/compartir CV simple (ver `PRODUCTO.md`).
- Stack: Astro + TS + Tailwind v4 + Supabase + Cloudflare Pages.
- Este archivo reemplaza al historial anterior `.roadmap.md` (refactor visual). Se mantiene como fuente única.

---

## Hecho

### Refactor visual ámbar → índigo (histórico, completado)
> Resumen de lo ejecutado anteriormente (T1–T10). Detalle fino estaba en `.roadmap.md`.

- **T1** Tokens + páginas de auth (`global.css`, `confirm`, `actualizar-contrasena`, `recuperar`) con sistema `accent*`.
- **T2** Página principal (`index.astro`): hero, CTAs y ajustes visuales a tokens accent.
- **T3** `mi-cv.astro` + `panel.ts`: tabs, inputs, estados y botones migrados a tokens accent (semánticos conservados: éxito/error/WhatsApp/marca).
- **T4** Render dinámico (`cartelera.ts`, `cv-render.ts`) con tokens accent.
- **T5** Exportación PDF (`pdf.ts`) con color de acento definido en constantes.
- **T6** Verificación final: build OK, residuos de identidad vieja solo excepciones justificadas (tinta PDF, verdes semánticos, paleta de rubros en datos).
- **T7** Componentes globales + login (`LogoBrand`, `Header`, `BottomNav`, `CiudadAutocomplete`, `login.astro`).
- **T8** Páginas públicas del CV (`cv/[id].astro`, `cv/ejemplo.astro`).
- **T9** Corrección botón “Volver” muerto en home.
- **T10** Fix dark mode (tema separado de imports de Supabase en `Layout.astro`).

### CV Moderno “vivo” (azul + cyan) — 2026-12-11
- `src/styles/global.css`: variables scoped `.cv-moderno` (dark/light) con paleta azul y `--cv-modern-cyan`.
- `src/utils/cv-render.ts`: Moderno con franja superior gradiente accent→cyan, hero con anillo degradado, nombre más destacado, subtítulo con ciudad (si existe), secciones en estilo editorial (título accent + línea gradiente). `renderCvHtml` envuelve Moderno en `.cv-moderno`.
- Commits: `eba9b68` (feat cv), `261f333` (feat mi-cv modo demo/ajustes) — pusheados a `main`.

### Mi CV: modo demo y ajustes UI — 2026-12-11
- `src/pages/mi-cv.astro`, `src/scripts/mi-cv/panel.ts`, `src/scripts/mi-cv/demo.ts` (cambios de modo demo/UX según commit `261f333`).

---

## En curso
- (nada definido ahora mismo)

---

## Pendientes (priorizables)

### CV / Diseño
- [ ] Ajuste fino de paleta Moderno (matiz/intensidad azul-cyan, posible segundo acento puntual).
- [ ] Restaurar tildes/acentos correctamente en `src/utils/cv-render.ts` (hoy hay textos sin tilde por limpieza de mojibake: “Sobre mi”, “Direccion”, etc.).
- [ ] Composición Moderno en desktop: evaluar layout de dos columnas (izq. contacto/datos, der. contenido) solo para formato `moderno`.
- [ ] Definir si mostrar **rubro/título buscado** en el CV visible (hoy no se muestra por decisión actual).
- [ ] Coherencia Clásico/Compacto: decidir si reciben toques de color/vida o se mantienen sobrios.
- [ ] Pulir selector/preview en `src/pages/cv/ejemplo.astro` (estados, copy) y validar casos (sin foto, campos vacíos, textos largos, mobile/tablet/desktop). Correr `pnpm typecheck` y `pnpm build` cuando aplique.

### Producto / futuro (según `PRODUCTO.md`, pospuesto)
- [ ] Formato de impresión/PDF “bonito” (dejado para después explícitamente).
- [ ] Evaluar mejoras de compartir/OG si se desean refinamientos adicionales.

### Repo / mantenimiento
- [ ] Revisar si quedan residuos de encoding/mojibake en otros archivos visibles (no solo CV) y normalizar gradualmente.
- [ ] Si se agrega un sistema de temas de CV más amplio, documentarlo aquí y en `PRODUCTO.md`/`AGENTS.md` si aplica.

---

## Notas
- Cambiar paleta global: editar tokens en `src/styles/global.css` (`:root`/`.light` y `@theme inline`) y revisar `theme.ts`, `Layout.astro`, `manifest.json`, `pdf.ts` si aplica.
- Semántica: verde/rojo reservados para éxito/error; WhatsApp mantiene verde de marca.
