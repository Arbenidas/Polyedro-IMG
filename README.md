# Polyedro IMG

**Trae una idea y sale una pieza lista para redes: un carrusel o una imagen,
editable capa por capa.**

Sitio: **https://polyedro-img.netlify.app**: se entra sin registrarse.

Escribes un tema, una pregunta o un enlace. GPT investiga el tema en la web,
escribe el texto de cada lámina y elige el diseño. El estudio dibuja la pieza
y genera la portada con IA. Después ajustas lo que quieras en el editor
(textos, imágenes, colores, orden de las láminas) y la descargas en PNG o ZIP.

Es un proyecto hermano de **polyedro-editorial**: usa la misma base de datos,
el mismo motor de carruseles y el mismo editor. Una pieza creada aquí también
se puede abrir allí.

---

## Cómo se usa

1. **Abre el sitio.** No hay login: todo el que entra usa la misma cuenta del
   estudio y ve la misma galería.
2. **Escribe la idea** y elige **Carrusel** (5–7 láminas) o **Imagen** (una
   sola pieza). Si quieres, abre *Estilo y colores* para elegir uno de los 4
   estilos o tus propios colores; si no, la IA decide.
3. **Pulsa Generar.** Tarda entre 30 y 90 segundos.
4. **Edita.** Se abre el editor por capas con la portada generándose. Cambia
   textos, imágenes, el orden de las láminas o añade láminas nuevas.
5. **Descarga** las láminas a doble resolución, o copia el texto para la
   publicación (gancho, descripción y llamada a la acción).

Todo lo creado queda en la **Galería del estudio**, en la portada.

## Cómo funciona por dentro

```
Navegador (Angular, Netlify)                 Supabase de Polyedro
┌───────────────────────────┐   sesión     ┌──────────────────────────────┐
│ 1. Abre el sitio          │────────────▶ │ Edge Function img-openai     │
│    (sin login)            │ ◀─────────── │  · emite la sesión de la     │
│                           │              │    cuenta compartida         │
│ 2. Idea + formato         │──"idea"────▶ │  · GPT + búsqueda web →      │
│                           │ ◀─ carrusel ─│    carrusel v2 validado      │
│ 3. Guarda la pieza        │────────────▶ │ Tablas editorial_topics /    │
│                           │              │ editorial_outputs            │
│ 4. Editor: compone las    │──"image"───▶ │  · gpt-image-2 → portada     │
│    láminas, pide portada  │ ◀── PNG ─────│  · tope diario de gasto      │
│ 5. Guarda la imagen       │────────────▶ │ Storage (assets)             │
└───────────────────────────┘              └──────────────────────────────┘
                                                      │
                                              API de OpenAI (la clave
                                              solo vive en la función)
```

- **El texto** lo escribe GPT (`gpt-4.1` por defecto) con búsqueda web, en el
  mismo formato que polyedro-editorial: cada lámina usa una *receta* (portada,
  pasos, comparación, dato, mito/realidad, cierre…) con límites de caracteres
  para que se lea en cinco segundos. La función valida y recorta la respuesta
  antes de devolverla (`supabase/functions/img-openai/carousel.ts`).
- **El diseño** lo dibuja el motor de carruseles de Polyedro en uno de 4
  estilos: *Stickers*, *Bento oscuro*, *Neo brutal* y *Suizo*.
- **Las imágenes** las genera `gpt-image-2.6-sunburst` desde la misma función, con fondo
  transparente cuando son objetos que van delante del titular.
- **La clave de OpenAI nunca llega al navegador**: solo la Edge Function la
  conoce.

### Un solo usuario y tope de gasto

No hay cuentas: la función crea (una vez) la cuenta `estudio@polyedro-img.invalid`
en la base de Polyedro y entrega su sesión a cada navegador
(`shared-user.ts`). Por eso **todos ven y pueden editar todo**.

Como el sitio es público, la función limita el gasto de OpenAI por día
(`budget.ts`; la cuenta se guarda en el bucket privado `polyedro-img-usage`):

| Límite | Por defecto | Variable de la función |
|---|---|---|
| Ideas al día (todo el estudio) | 40 | `POLYEDRO_IMG_DAILY_IDEAS` |
| Ideas al día por visitante | 15 | `POLYEDRO_IMG_VISITOR_IDEAS` |
| Imágenes al día (todo el estudio) | 40 | `POLYEDRO_IMG_DAILY_IMAGES` |
| Imágenes al día por visitante | 15 | `POLYEDRO_IMG_VISITOR_IMAGES` |

Costo aproximado: una idea (texto + búsqueda) ~US$0.02–0.05; una portada en
calidad máxima ~US$0.17–0.25.

## Estructura del repo

| Ruta | Qué hay |
|---|---|
| `apps/web` | La web en Angular 20. Lo propio de este proyecto está en `src/app/features/studio` (portada, editor, servicios de OpenAI) y en `src/app/core/shared-session.service.ts`. El resto viene de polyedro-editorial. |
| `supabase/functions/img-openai` | La Edge Function: `index.ts` (operaciones), `carousel.ts` (prompt y validación del carrusel), `budget.ts` (tope diario), `shared-user.ts` (cuenta compartida). |
| `packages/contracts` | Tipos compartidos, copiados de polyedro-editorial. |
| `scripts/` | `generate-runtime-config.mjs` (configuración pública de la web) y `sync-from-editorial.sh` (traer cambios de polyedro-editorial). |
| `.github/workflows/deploy.yml` | Despliegue automático. |

### Operaciones de la función `img-openai`

| `operation` | Qué hace | Gasta tope |
|---|---|---|
| `session` | Entrega la sesión de la cuenta compartida. | No |
| `usage` | Cuánto se ha gastado hoy. | No |
| `idea` | Idea → carrusel v2 (`format`: `carousel` o `single`; `style` y `palette` opcionales). | 1 idea |
| `carousel-art`, `image`, `creative`, `edit` | Generan o editan imágenes con `gpt-image-2.6-sunburst`. | 1 imagen |

## Ejecutar en local

```bash
pnpm install
cp .env.example .env     # SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY de polyedro-editorial
pnpm dev                 # http://localhost:3002
```

La web local usa la función ya desplegada en Supabase, así que genera de verdad
(y gasta del mismo tope).

## Despliegue

Cada push a `main` ejecuta `.github/workflows/deploy.yml`:

1. Copia `OPENAI_API_KEY` de los secrets de GitHub a la función y despliega
   `img-openai` en la Supabase de Polyedro.
2. Construye la web y la publica en Netlify.

Configuración del repo (Settings → Secrets and variables → Actions):

| Tipo | Nombre | Valor |
|---|---|---|
| Secret | `OPENAI_API_KEY` | Clave de la API de OpenAI |
| Secret | `NETLIFY_AUTH_TOKEN` | Token personal de Netlify |
| Secret | `SUPABASE_ACCESS_TOKEN` | Token personal de Supabase |
| Variable | `NETLIFY_SITE_ID` | Id del sitio `polyedro-img` |
| Variable | `SUPABASE_PROJECT_REF` | Ref del proyecto de Polyedro |
| Variable | `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` | Los públicos de polyedro-editorial |

Para cambiar un límite o el modelo, añade la variable como secreto de la
función en Supabase (por ejemplo `OPENAI_TEXT_MODEL`, `OPENAI_IMAGE_MODEL`,
`POLYEDRO_IMG_DAILY_IMAGES`).

## Mantenerlo al día con polyedro-editorial

```bash
pnpm sync:editorial      # trae de nuevo motor, editor y contratos
pnpm check-types && pnpm build
```

El sync no pisa los archivos adaptados aquí (lista `KEEP` en el script).
Este repo no trae migraciones: el esquema de la base lo administra
polyedro-editorial.
