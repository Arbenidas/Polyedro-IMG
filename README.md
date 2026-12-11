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

## Mantener la misma base

```bash
pnpm sync:editorial    # copia de nuevo motor, editor y contratos
pnpm check-types && pnpm build
```

Este repo no trae migraciones: el esquema lo administra polyedro-editorial.
