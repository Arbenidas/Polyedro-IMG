# Polyedro IMG

Estudio de imágenes y carruseles para redes sociales, **editables por capas**.
Es un side project de [`polyedro-editorial`](../../Code/polyedro-editorial) y usa
**la misma base**: la misma Supabase (cuentas, espacios, fichas, salidas y
assets), el mismo API Quarkus (investigación y borradores de carrusel) y el
mismo motor de carrusel y editor Fabric. Una pieza creada aquí se abre en
Polyedro Editorial y al revés.

Lo nuevo de este repo: las imágenes las dibuja **OpenAI** (`gpt-image-1`) desde
una Edge Function de Supabase, con fondo transparente para objetos y stickers.

## Flujos

1. **Desde una idea** (igual que Polyedro): `/brands/:id/ideas/new` investiga,
   guarda la ficha, pide el carrusel al API y abre el editor.
2. **Lienzo creativo**: en el estudio describes la imagen, eliges estilo,
   formato (4:5, 1:1, 9:16), paleta y calidad; se genera con OpenAI y se abre
   como una pieza con la imagen y el titular en capas separadas.
3. **Lienzo en blanco**: un titular editable sobre un fondo de color.

En el editor: panel *Imagen IA* (capas generadas con OpenAI, recortadas o
escena completa), capas, texto, formas, fondo, deshacer/rehacer, y descarga a
2× (PNG o ZIP).

## Estructura

| Ruta | Contenido |
|---|---|
| `apps/web` | Angular 20. `features/studio` es propio de este repo; el resto viene de polyedro-editorial. |
| `packages/contracts` | Copia de los contratos de polyedro-editorial. |
| `supabase/functions/img-openai` | Edge Function que llama a OpenAI (la clave no llega al navegador). |
| `scripts/sync-from-editorial.sh` | Trae los cambios del motor/editor/contratos de polyedro-editorial. |

Archivos de polyedro-editorial **adaptados** aquí (el sync no los pisa):
`app.routes.ts`, `app.component.ts`, `shared/app-header.component.ts`,
`core/runtime-config.ts`, `auth/workspace-redirect.component.ts`,
`workspace/workbench-visuals.service.ts` (OpenAI), `carousel/carousel-art.ts`
(recorte de PNG transparentes), `workspace/draft-launcher.logic.ts`,
`workspace/social-workbench.component.html`.

## Ejecutar en local

```bash
pnpm install
cp .env.example .env        # SUPABASE_URL / SUPABASE_PUBLISHABLE_KEY de polyedro-editorial
pnpm dev                    # http://localhost:3002
```

Para el flujo *desde una idea* necesitas el API de Polyedro: en
polyedro-editorial ejecuta `pnpm dev:quarkus` (puerto 8888); `/api` se redirige
ahí (`POLYEDRO_API_PROXY`).

## OpenAI (Edge Function `img-openai`)

```bash
supabase link --project-ref <ref-de-polyedro>
supabase secrets set OPENAI_API_KEY=sk-... POLYEDRO_IMG_ORIGINS=http://localhost:3002
pnpm functions:deploy
```

Variables opcionales: `OPENAI_IMAGE_MODEL` (por defecto `gpt-image-1`),
`OPENAI_IMAGE_QUALITY` (`low` | `medium` | `high`, por defecto `high`).

La función exige una sesión de Supabase real. Solo para probar en local sin
login: `POLYEDRO_IMG_ALLOW_ANONYMOUS=true` con `pnpm functions:serve`.

Costo aproximado por imagen con `gpt-image-1`: boceto ~US$0.01–0.02,
buena ~US$0.04–0.06, máxima ~US$0.17–0.25 (el estudio muestra el estimado).

## Despliegue (GitHub Actions → Netlify + Supabase)

Sitio: https://polyedro-img.netlify.app. Cada push a `main` ejecuta
`.github/workflows/deploy.yml`, que:

1. copia `OPENAI_API_KEY` de los secrets de GitHub a los secretos de la Edge
   Function y despliega `img-openai` en la Supabase de Polyedro;
2. construye la web (con login, sin modo local) y la publica en Netlify.

Configuración del repo (Settings → Secrets and variables → Actions):

| Tipo | Nombre | Valor |
|---|---|---|
| Secret | `OPENAI_API_KEY` | clave de la API de OpenAI |
| Secret | `NETLIFY_AUTH_TOKEN` | token personal de Netlify |
| Secret | `SUPABASE_ACCESS_TOKEN` | token personal de Supabase |
| Variable | `NETLIFY_SITE_ID` | id del sitio `polyedro-img` |
| Variable | `SUPABASE_PROJECT_REF` | ref del proyecto de Polyedro |
| Variable | `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` | los públicos de polyedro-editorial |

El API de Polyedro solo acepta por CORS el dominio de polyedro-editorial, así
que `/api` pasa por un proxy de Netlify (`apps/web/public/_redirects`). Los
proxys de Netlify cortan a los ~26 s: el lienzo creativo y el editor no pasan
por ahí, pero crear un carrusel *desde una idea* puede tardar más. Para eso
hay que añadir `https://polyedro-img.netlify.app` a
`quarkus.http.cors.origins` del API y apuntar `POLYEDRO_API_URL` a Cloud Run.

## Mantener la misma base

```bash
pnpm sync:editorial    # copia de nuevo motor, editor y contratos
pnpm check-types && pnpm build
```

Este repo no trae migraciones: el esquema lo administra polyedro-editorial.
