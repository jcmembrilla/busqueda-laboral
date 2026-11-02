# Arquitectura de base de datos — Búsqueda Laboral

## Estado

Este documento es una propuesta para la aplicación laboral independiente. No es
una migración SQL ni una instrucción para cambiar la base de datos de Comercio
Local. No se creó ningún proyecto Supabase, tabla, bucket, política o dato.

La aplicación laboral debe usar un proyecto Supabase separado, con sus propias
credenciales, usuarios de Auth, almacenamiento, políticas RLS y copias de
seguridad. Las migraciones laborales que ya existen en el repositorio de Comercio
Local se conservan únicamente como historial del proyecto anterior.

## Objetivos

- Separar los datos y permisos laborales de los perfiles de comercios.
- Permitir que cada persona cree y gestione su propio CV.
- Publicar solo perfiles que la persona haya activado.
- No hacer públicos por accidente el email, teléfono ni domicilio personal.
- Facilitar la baja de una cuenta y la eliminación asociada de sus datos.

## Modelo inicial propuesto

### `candidatos`

Un registro por usuario autenticado. Contiene los datos que pueden mostrarse en
la ficha pública cuando el CV está publicado.

| Campo            | Tipo sugerido | Regla                                                       |
| ---------------- | ------------- | ----------------------------------------------------------- |
| `id`             | `uuid`        | Clave primaria, generada por la base                        |
| `user_id`        | `uuid`        | FK única a `auth.users(id)`, `ON DELETE CASCADE`            |
| `nombre`         | `text`        | Obligatorio                                                 |
| `ciudad`         | `text`        | Obligatorio para publicar                                   |
| `rubro`          | `text`        | Opcional al crear; requerido si se decide filtrar por rubro |
| `sobre_mi`       | `text`        | Presentación breve                                          |
| `habilidades`    | `text`        | Resumen de habilidades                                      |
| `experiencia`    | `text`        | Resumen de experiencia                                      |
| `disponibilidad` | `text`        | Disponibilidad laboral                                      |
| `foto_path`      | `text`        | Ruta del objeto en Storage, no una URL arbitraria           |
| `activo`         | `boolean`     | `false` por defecto; controla la publicación                |
| `created_at`     | `timestamptz` | Fecha de creación                                           |
| `updated_at`     | `timestamptz` | Actualizado mediante trigger                                |

Usar `text` para `rubro` al inicio evita acoplar la base a una lista que todavía
puede cambiar. Si se necesita administrar rubros desde la aplicación, se puede
agregar una tabla de catálogo en una etapa posterior.

### `contacto_candidatos`

Separar el contacto reduce el riesgo de filtrar datos personales al consultar
fichas públicas.

| Campo              | Tipo sugerido | Regla                                                  |
| ------------------ | ------------- | ------------------------------------------------------ |
| `candidato_id`     | `uuid`        | PK y FK a `candidatos(id)`, `ON DELETE CASCADE`        |
| `email`            | `text`        | Privado por defecto                                    |
| `whatsapp`         | `text`        | Privado por defecto                                    |
| `direccion`        | `text`        | Omitir si el producto no la necesita                   |
| `contacto_publico` | `boolean`     | `false` por defecto; requiere consentimiento explícito |
| `updated_at`       | `timestamptz` | Actualizado mediante trigger                           |

No duplicar nombre, localidad o estado de publicación en esta tabla: se obtienen
mediante la relación con `candidatos`.

## Acceso y Row Level Security

- Activar RLS en todas las tablas y en `storage.objects`.
- En `candidatos`, permitir a cada usuario autenticado insertar, consultar,
  actualizar y borrar únicamente la fila cuyo `user_id = auth.uid()`.
- La lectura pública de candidatos debe devolver solo candidatos activos y solo
  los campos públicos. Preferir una vista de columnas explícitas o un endpoint
  que valide el estado, en lugar de exponer la tabla completa.
- En `contacto_candidatos`, permitir acceso directo únicamente al dueño. Para
  mostrar un medio de contacto públicamente, exigir `contacto_publico = true` y
  devolver solo el dato autorizado mediante una función o endpoint con límites
  de frecuencia.
- Las operaciones administrativas deben pasar por funciones de servidor que
  verifiquen el usuario y el rol. La clave `service_role` nunca debe llegar al
  navegador.
- Definir expresamente qué datos son obligatorios para pasar de borrador a
  publicación y validar esas reglas en servidor/base de datos.

## Storage de fotos

- Crear un bucket separado, por ejemplo `fotos-candidatos`, en el proyecto
  Supabase laboral.
- Guardar en `foto_path` solo la ruta del objeto, sin tokens ni URLs firmadas.
- Organizar rutas por propietario, por ejemplo `<user_id>/<uuid>.webp`.
- Permitir subir, reemplazar y borrar solo dentro de la carpeta del usuario
  autenticado; validar tamaño, MIME y dimensiones antes de guardar.
- La lectura pública de fotos requiere una decisión de producto: bucket público
  con lectura solo de imágenes consentidas de CV publicados, o bucket privado con
  URLs firmadas. No almacenar información personal en nombres de archivos.
- Borrar la foto al retirar el CV o eliminar la cuenta, según la política de
  retención que se defina.

## Índices y consistencia

Índices iniciales sugeridos:

- Índice único de `candidatos(user_id)`.
- Índice parcial para candidatos activos por `ciudad`.
- Índice parcial para candidatos activos por `rubro`, si el filtro se usa.
- Índice compuesto `(ciudad, rubro)` parcial para activos si las consultas
  frecuentes combinan ambos filtros y los datos justifican ese índice.

Agregar una restricción o trigger para mantener `updated_at`. Antes de agregar
búsqueda de texto completo, medir las consultas reales; evitar índices que no
respalden una consulta concreta.

## Flujos de datos

1. Supabase Auth crea la cuenta en el proyecto laboral.
2. El usuario autenticado crea su candidato en estado inactivo.
3. La aplicación valida los campos y el consentimiento de publicación.
4. Al publicar, el perfil pasa a activo y aparece en las consultas públicas
   limitadas a campos no sensibles.
5. El propietario puede despublicar, editar o eliminar su ficha.
6. La baja de Auth elimina en cascada el candidato y sus datos de contacto; una
   función de servidor elimina también los objetos de Storage asociados.

## Decisiones pendientes antes de implementar

- Nombre y dominio definitivos de la nueva aplicación y del proyecto Supabase.
- Si se permite mostrar WhatsApp o email públicamente, con qué consentimiento y
  si se intermedia el contacto.
- Si la dirección se necesita; recomendación inicial: no recopilarla.
- Rubros válidos y si se administran como catálogo.
- Política de conservación de CVs inactivos y de datos tras eliminar una cuenta.
- Visibilidad y expiración de las fotos de CV.
- Si habrá solicitudes de empleo o solo contacto directo; no crear tablas para
  funcionalidades aún no decididas.

## Migración de datos existente

No mover automáticamente filas, archivos ni usuarios desde la base de Comercio
Local. Antes de cualquier migración se necesita una decisión explícita sobre
consentimiento, correspondencia de cuentas, datos a conservar, validación y
periodo de transición. La base anterior y sus migraciones históricas permanecen
sin cambios hasta contar con esa aprobación.
