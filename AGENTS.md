# Polyedro IMG · contexto para agentes

Resumen de todo lo decidido y construido hasta el 13 dic 2026, para que cualquier
agente (Antigravity, Claude, Codex…) pueda seguir el trabajo sin la conversación
original. **Este repo es público: no escribas aquí claves, tokens ni datos personales.**

## Reglas del dueño (obligatorias)

- **Idioma:** se habla y se escribe en español (textos de la app, commits, documentación).
- **Commits:** nunca añadir `Co-Authored-By` ni ninguna firma de IA.
- **Git:** un solo repo, `Arbenidas/Polyedro-IMG` (remoto `origin`). El repo
  `polyedro-img-studio` está abandonado: no se le hace push.
- **No hacer commit ni push sin que el dueño lo pida.** Push a `main` = despliegue
  automático de la web (Netlify) y de las funciones de Supabase (`.github/workflows/deploy.yml`).
- **Cuentas (desde el 14 dic 2026):** para usar el estudio hay que entrar en `/entrar`
  con Google (opción principal) o con correo y contraseña (registro abierto, recuperación por correo). Cada cuenta tiene su galería,
  su marca y su tope diario. La portada (`/`) sigue siendo pública.
- **Biblioteca pública:** plantillas, showrooms, inspiraciones y todo lo creado con la
  antigua cuenta compartida (`estudio@polyedro-img.invalid`, hoy en `img_library_owners`)
  es de todos, de solo lectura; «Usar» hace una copia en la galería propia.
- **Gasto de OpenAI:** tope diario por cuenta (`img_profiles.daily_images`/`daily_ideas`,
  reservado con la función SQL `img_reserve`) más un tope global en `img-openai`.
  No gastar imágenes en pruebas sin necesidad.
- **Secretos:** nunca pedirlos en el chat ni escribirlos en archivos del repo.
  Van en `.env` (local, fuera de git) o en los secretos de Supabase/GitHub.

## Qué es

Estudio para crear publicaciones de redes: escribes una idea y sale un carrusel o
una imagen, editable por capas. Web: https://polyedro-img.netlify.app

Proyecto hermano de **polyedro-editorial**: comparte la base de Supabase, el motor
de carruseles y el editor (`scripts/sync-from-editorial.sh` trae cambios de allí).

## Stack y comandos

- pnpm monorepo: `apps/web` (Angular 20, standalone, signals, `@if/@for`, Fabric 7 en
  el editor), `packages/contracts`, `supabase/functions` (Deno).
- Node 22 (`.nvmrc`), pnpm 11.
- Arrancar la web: `pnpm dev` en la raíz (genera `runtime-config.js` y lanza `ng serve`).
- Tipos: `pnpm check-types` (en la raíz o en `apps/web`).
- Build de prueba: `cd apps/web && npx ng build --configuration development --output-path /tmp/polyedro-build`.
- Las funciones no se pueden probar con Deno aquí (no está instalado); chequeo de
  sintaxis: `npx --yes esbuild@0.25.0 supabase/functions/img-openai/index.ts --format=esm --log-level=error`.

## Mapa de la app (sidebar)

| Ruta | Componente | Qué hace |
| --- | --- | --- |
| `/brands/:id/estudio` | `studio/studio-home` | **Crear**: tipo (Marca personal, Técnico, Producto), idea, tus fotos, referencias, estilo, Carrusel/Imagen, Arte IA/Por capas. Debe caber en pantalla sin scroll (1440×900 y 1280×800). |
| `/brands/:id/inspiracion` | `studio/inspiration-page` | **Inspiración Arte IA**: 10 láminas + 56 carruseles de los showrooms + piezas propias. «Usar como inspiración» abre Crear con `?inspiracion=<id>`. |
| `/entrar` | `auth/entry-page` | Google, o correo y contraseña (entrar, crear cuenta, recuperar). Recibe la vuelta de Google y los enlaces del correo (`?modo=nueva`). |
| `/brands/:id/galeria` | `studio/gallery` | Todo lo creado (miniaturas guardadas, caché local). |
| `/brands/:id/biblioteca` | `studio/gallery` (modo biblioteca) | Piezas públicas del estudio; «Usar» las copia a tu galería. |
| `/brands/:id/lienzo` | `studio/blank-design` | Diseño en blanco: tamaño + fondo y abre el editor vacío. |
| `/brands/:id/plantillas` | `studio/templates-showroom` | 84 plantillas por capas (redes, tecnología, imprenta…). |
| `/brands/:id/admin/:tab` | `admin/admin-page` | **Modo admin** (solo `role = admin`, sección «Admin» del sidebar): `resumen` (uso 30 días), `usuarios` (rol, topes, bloqueo), `prompts` (taller), `plantillas` (cómo crear y publicar plantillas). |
| `/brands/:id/marca` | `studio/brand-kit` | Mi marca: logo, colores, brief, referencias fijas. |
| `/brands/:id/outputs/:outputId` | `studio/carousel-editor` | Editor por capas (`workspace/social-workbench`). |

El sidebar está en `apps/web/src/app/shared/app-header.component.ts`.

## Cómo se genera una pieza

1. Crear → `StudioService.planFromIdea` (investiga y escribe) → revisión del plan → `buildFromPlan`.
2. El contenido guarda `directorDesign` (approach `full-ai` o por capas, `imageStyle`,
   `concept`, colores, `styleReferenceUrl`, y opcionalmente `photos` y `styleLock`).
3. El editor (`carousel-editor.component.ts`) pide cada lámina a la función
   `img-openai` con `operation: "full-slide"` (1088×1360; usa el endpoint de edits si hay
   referencia o fotos).
4. **Inspiración:** `styleLock` (estilo + paleta de la inspiración) y `styleLocked: true`
   hacen que la estética de la inspiración mande sobre la regla de «papel claro» de la función.
5. **Tus fotos:** hasta 3 fotos (`contentImages`) que la IA mantiene fieles en la lámina.

## Inspiración

- `studio/inspiration.ts`: las 10 láminas propias (`INSPIRATIONS`) y `ALL_INSPIRATIONS`.
- `studio/inspiration-showrooms.ts`: **generado** desde `public/showrooms/*/data.js`
  (no editar a mano). Miniaturas en `public/inspiracion/sr/`; las láminas grandes son
  las de `public/showrooms/…`.
- `studio/inspiration.service.ts`: piezas Arte IA propias (`mine`), `find(id)` y `fullImage`.

## Almacenamiento (arquitectura actual)

- **Netlify** sirve gratis la web, plantillas, showrooms e inspiración (`apps/web/public`).
- **Supabase:** base de datos (tabla `editorial_assets` y demás), funciones
  (`img-openai`, `img-product`, `img-r2`) y Storage con las imágenes antiguas y las miniaturas.
- **Cloudflare R2** (activo desde el 13 dic 2026): las imágenes **nuevas** se suben
  directo al bucket `polyedro-img` con enlaces firmados por la función `img-r2`. En la
  base quedan como `r2:<owner_id>/…` (la restricción `editorial_assets_storage_path_check`
  acepta ambos formatos; migración `supabase/migrations/20261213_editorial_assets_r2_paths.sql`).
  Pasos y cómo apagarlo (`R2_UPLOADS=off`) en `supabase/functions/img-r2/README.md`.
- **Caché del navegador** (`editor/image-cache.ts`, IndexedDB, 300 MB): cada imagen se
  descarga una sola vez por ruta. Lógica en `editor/remote-asset.service.ts`.
- polyedro-editorial usa la misma base y **no entiende** las rutas `r2:`.

## Carpetas que no son de la app

- `design-lab/`: scripts y salidas de los experimentos (showrooms). Las salidas pesadas no van a git.
- `public/showrooms/`: los showrooms publicados (índice en `public/showrooms/list.js`).
- `muestras-full-ia/`: 10 imágenes de prueba, fuera de git.

## Cuentas y permisos (migración `20261214_img_cuentas_biblioteca.sql`)

- `img_profiles`: rol (`member`/`admin`), topes diarios y bloqueo. Se crea al entrar
  (RPC `img_profile_ensure`); rol y topes no se cambian desde el navegador.
- `img_usage`: uso diario por cuenta. `img_reserve(user, kind)` lo reserva de forma atómica
  (solo la clave de servicio puede llamarla).
- `img_library_owners`: cuentas cuyo contenido es biblioteca. Políticas añadidas de solo
  lectura sobre `editorial_outputs`, `editorial_assets` y Storage; `img-r2` firma lecturas
  de esas rutas. La base es compartida con polyedro-editorial: solo se añade, nunca se quita.
- Google necesita el proveedor activado en Supabase (Auth → Sign In / Providers → Google, con
  el Client ID y secreto de un cliente OAuth de Google Cloud cuya URI de redirección es
  `https://opzcrillspjcpmljnerr.supabase.co/auth/v1/callback`). Sin él, el botón avisa.
- Los enlaces del correo y la vuelta de Google necesitan las URLs de vuelta
  (`https://polyedro-img.netlify.app/**` y `http://localhost:3002/**`) en Auth → URL Configuration,
  y un SMTP propio para llegar a cualquier correo (el de Supabase solo envía al equipo).

## Modo admin (migración `20261215_img_admin.sql`)

- Funciones SQL solo admin: `img_admin_users()`, `img_admin_set_user(...)` (no deja quitarse
  el admin ni bloquearse), `img_admin_usage(días)`.
- **Taller y laboratorio de prompts:** los originales siguen en el código de `img-openai`
  (`director.ts`: `rules.harmony`, `director.full-ai-rules`, `director.editorial-rules`,
  `research.prompt`, `inspiration.list`, estilos `style.<id>`; `index.ts`: `slide.*`
  de oficio, zonas seguras, recorte 2:3→4:5, iluminación, referencias y fotos; `image.*`
  y `treatment.*` de recortes por capas; `product.*` usados también por `img-product`).
  Lo que un admin cambia va a `img_prompts` (historial en `img_prompt_versions`).
  `operation: "admin-test"` (solo admin) permite probar borradores en memoria
  (`preview-prompt`, `plan`, `slide`, `image`) sin afectar a producción.
- **Estilos propios (`img_custom_styles`):** el admin puede crear estilos nuevos en borrador,
  probarlos en el laboratorio, usar el resultado como portada y publicarlos (`published = true`)
  para que aparezcan automáticamente en Crear y en `img-openai`.
- **Inspector de plantillas:** en `/admin/plantillas` se inspecciona la estructura interna
  (paleta, fuentes y capas) de las 84 plantillas por capas.
- **Biblioteca:** en `/biblioteca` un admin oculta o muestra piezas (`img_library_hidden`); en su
  Galería, «Publicar en la biblioteca» llama a `img-r2` `action: "publish"`, que copia la pieza
  y sus imágenes a la cuenta de biblioteca (el original no cambia).

## Historial reciente (de más nuevo a más viejo)

- `aa2ad15` Inspiración con página propia en el sidebar y showrooms; Crear sin scroll.
- `d63b102` La base acepta rutas `r2:`.
- `b550d45` / `308b03a` Caché de imágenes en el navegador y R2 opcional.
- `f3e56b1` Inspiración Arte IA en Crear, filtros de imprenta (riso, linóleo, bitmap,
  trama, fotocopia, serigrafía), biblioteca de elementos, fuentes nuevas y Diseño en blanco.
- `56fb13e` 50 plantillas por capas con showroom y estilo collage de imprenta.
- `ec0befa` Showrooms en versión móvil con visor y zoom.

## Pendiente / ideas

- Fase 2 de cuentas: claves de API por usuario, función `polyedro-api` y conector MCP local.

- Probar una generación real con **fotos propias** y con una inspiración de fondo oscuro
  (ya desplegado, sin probar de punta a punta para no gastar cupo).
- La primera imagen nueva guardada en R2 desde una generación real aún no se ha visto.
- Con ventanas muy bajas (≈600 px) Crear sigue necesitando scroll; la barra «Crear» queda fija abajo.
- Falta la portada `public/styles/personal/photo-editorial.jpg` (404 inofensivo, hay respaldo).
