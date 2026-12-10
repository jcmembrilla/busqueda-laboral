# Búsqueda Laboral — Documento de Producto

## 1. Resumen
**Búsqueda Laboral** es una app web (PWA) mobile-first para crear un CV simple, tenerlo siempre disponible online y compartirlo o imprimirlo cuando haga falta.

La propuesta es quitarle fricción al currículum: que cualquier persona pueda armar uno claro en minutos, sin tecnicismos y sin depender de un archivo en papel.

## 1.1 Alcance (enfoque actual)

**Ahora (MVP):** la app está enfocada en las personas que buscan trabajo y necesitan su CV.
- Crear y editar un CV fácil.
- Elegir plantilla/formato.
- Publicarlo en la cartelera o dejarlo oculto.
- Compartirlo por link y descargarlo/imprimirlo en PDF.
- Que el CV quede siempre online.

**Más adelante (posibilidad futura):** sumar un perfil para empleadores que quieran publicar búsquedas laborales/ofertas y contactar candidatos. Esta parte **no está en el alcance actual**; se define y construye después, sin complicar la experiencia principal de crear CV.

## 2. Problema
- Muchas personas no tienen un CV actualizado, o lo pierden en archivos/PDF viejos.
- Armar un CV suele sentirse difícil, largo o "demasiado técnico".
- Herramientas como LinkedIn resuelven otro problema (red profesional), pero resultan complejas para quien solo necesita un CV claro y listo para compartir.
- Cuando alguien necesita enviar su CV, muchas veces no lo tiene a mano.

## 3. Propuesta de valor
- **Siempre online:** el CV queda disponible en la web, listo para abrir, compartir o imprimir.
- **Fácil y rápido:** se crea en pocos pasos, con lenguaje simple.
- **Editable en cualquier momento:** actualizar datos no implica rehacer un documento.
- **Control de visibilidad:** la persona decide si su CV se muestra público en la app o se oculta.
- **Sin papel:** el CV deja de ser un archivo que se pierde; pasa a ser un perfil siempre accesible.

## 4. Público objetivo
Personas que buscan trabajo o quieren tener su CV listo, sin importar el rubro ni el nivel técnico. Ejemplos:
- Albañil, electricista, pintor, personal de limpieza.
- Empleado/a de comercio, gastronomía, atención al cliente.
- Estudiante o primer empleo.
- Técnico/a o programador/a.

**Idea central:** si una persona sabe contar qué hace y cómo contactarla, tiene que poder crear su CV en la app.

## 5. Principios de producto
1. **Facilidad primero:** menos pasos, menos campos obligatorios, menos dudas.
2. **Lenguaje simple:** nada de jerga técnica ni términos de "perfil profesional corporativo".
3. **UI limpia y semi-minimalista:** pocos botones, jerarquía visual clara, foco en la acción principal.
4. **Mobile-first:** se diseña primero para celular; en PC se adapta bien.
5. **Útil sin completar todo:** con lo básico ya se puede tener un CV válido.
6. **Control del usuario:** publicar/ocultar, editar, compartir e imprimir cuando quiera.
7. **Moderno pero sobrio:** se ve actual, sin recargar la interfaz.

## 6. Funcionalidades principales (núcleo)

### 6.1 Crear CV
- Formulario simple para cargar datos personales y laborales.
- Campos esenciales mínimos (ej.: nombre, ciudad/localidad, contacto).
- Campos opcionales para enriquecer el CV (experiencia, habilidades, educación, foto, etc.) sin bloquear la creación.

### 6.2 Editar CV
- Edición rápida desde el perfil del usuario.
- Cambios guardados sin tener que "regenerar" el CV.

### 6.3 Publicar u ocultar
- **Público:** visible en la app (cartelera/listado) para que otros lo encuentren.
- **Oculto:** no aparece públicamente, pero la persona conserva su CV online para compartirlo/imprimirlo cuando quiera.

### 6.4 Compartir
- Enlace al CV para enviarlo por WhatsApp, mail o redes.
- La persona no necesita adjuntar archivos.

### 6.5 Imprimir / descargar
- Opción de imprimir o guardar en PDF.
- El formato impreso debe verse prolijo y legible.

### 6.6 Formatos/plantillas
- Varios formatos visuales para mostrar el mismo CV.
- El usuario carga los datos una vez y elige cómo verlo.

## 7. Experiencia por plataforma

### 7.1 Celular (prioridad)
- Se debe sentir como una app móvil.
- Botones y campos cómodos para tocar.
- Flujo corto: entrar, cargar, ver, compartir.
- CTA principal siempre claro (ej.: "Crear mi CV").

### 7.2 PC
- Misma funcionalidad, bien adaptada a pantalla grande.
- Buena lectura del CV y vista previa cómoda.
- No debe verse como "pantalla de celular estirada".

## 8. Estructura sugerida del CV (contenido)

### Básico (recomendado para empezar)
- Nombre y apellido
- Ciudad/localidad
- Rubro o tipo de trabajo que busca
- Contacto (WhatsApp/teléfono/email)

### Opcional (suma valor)
- Foto (opcional)
- Sobre mí / presentación breve
- Experiencia
- Habilidades
- Educación
- Disponibilidad
- Idiomas / herramientas (si aplica)

> Regla: lo opcional nunca debe frenar la creación del CV.

## 9. Diferencial frente a LinkedIn / otras apps

| Búsqueda Laboral | LinkedIn / apps complejas |
|---|---|
| Fácil y directo | Más técnico y cargado |
| Pensado para cualquier rubro/oficio | Sesgo más corporativo/profesional digital |
| CV listo en minutos | Perfil largo de completar |
| Pocos pasos y UI limpia | Muchas opciones, menús y funciones |
| Objetivo: tener y compartir tu CV | Objetivo: red social/proyección profesional |
| Sin necesidad de "armar marca personal" | Impulsa presencia y actividad constante |

## 10. Alcance y limpieza (por venir de otra app)
Esta app se desprendió de otra, por lo que puede tener contenido heredado que no sirva al nuevo objetivo. Revisar y quitar/ajustar:

- Textos, pantallas o flujos de la app anterior que no tengan relación con "crear/gestionar CV".
- Funciones que agreguen complejidad sin ayudar al objetivo principal.
- Nombres, categorías o secciones que confundan al usuario.
- Botones/acciones duplicadas o secundarias que compitan con la acción principal.

**Criterio de limpieza:** si una función no ayuda a crear, mejorar, mostrar, compartir o imprimir el CV, se cuestiona.

## 11. Funcionalidad futura (posibilidad)
> No forma parte del MVP actual. Se evalúa más adelante.

- **Empleadores:** cuentas para comercios/empleadores que quieran publicar búsquedas laborales.
- **Ofertas/búsquedas laborales:** publicar un puesto, con descripción y contacto.
- **Conexión empleador-candidato:** que un empleador encuentre CVs y se contacte (respetando privacidad).

**Condición para incorporarlo:** que no haga más compleja la experiencia principal de quien solo quiere crear su CV. Si se suma, debe tener su propio flujo separado y simple.

## 12. Sugerencias de mejora

### 11.1 Producto / UX
- **Crear en 2 momentos:** primero lo básico (para tener CV listo ya), después "mejorar mi CV" con opcionales.
- **Vista previa en vivo:** mostrar cómo queda el CV mientras se completa.
- **Un CTA principal por pantalla:** evitar múltiples botones compitiendo.
- **Microcopys simples:** ejemplos claros en cada campo ("Ej.: Albañil con 5 años de experiencia").
- **Estados vacíos útiles:** cuando no hay CV, mostrar un solo camino claro para crearlo.
- **Confirmación simple al publicar/ocultar:** que el usuario entienda qué significa cada estado.

### 11.2 Contenido y confianza
- **Dejar claro qué es público y qué no** (ej.: qué datos de contacto se muestran; definir política).
- **Foto opcional, nunca obligatoria.**
- **Evitar campos intimidantes:** reemplazar etiquetas duras por preguntas simples ("¿Qué sabés hacer?", "¿Dónde trabajaste?").

### 11.3 Formatos de CV
- Ofrecer **2 o 3 plantillas** bien diferenciadas (no muchas):
  - *Simple*: limpio, tipo lista, muy legible.
  - *Moderno*: más visual, con buen uso de tipografía/espacios.
  - *Compacto*: ideal para imprimir en una hoja.
- Mantener los mismos datos; cambiar solo la presentación.

### 11.4 Técnica / calidad
- Mantener enfoque PWA: carga rápida, usable en móvil, sensación de app.
- Cuidar accesibilidad: contraste, tamaño de letra, botones táctiles, labels claros.
- Asegurar que imprimir/PDF salga bien en A4 y en celular.
- Buen rendimiento en conexiones móviles (imágenes livianas, carga simple).

### 11.5 Qué evitar
- Convertir la app en red social (feed, likes, seguidores).
- Agregar funciones "tipo LinkedIn" que compliquen (endorsements, posteos, métricas complejas).
- Formularios largos de una sola vez.
- Demasiadas plantillas u opciones de personalización.

## 13. Métrica de éxito (simple)
- Una persona nueva puede crear y compartir su CV en pocos minutos.
- Puede editarlo sin ayuda.
- Puede elegir plantilla, publicar/ocultar e imprimir sin confundirse.
- El CV se entiende bien tanto en pantalla de celular como impreso.
