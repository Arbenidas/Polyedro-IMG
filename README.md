# Polyedro IMG

**Trae una idea y sale una pieza lista para redes: un carrusel o una imagen,
editable capa por capa.**

> **In English:** Polyedro IMG turns an idea into an editable carousel or image for social media. It is built with Angular, TypeScript, Supabase Edge Functions and the OpenAI API.

Sitio: **https://polyedro-img.netlify.app**. Se entra con Google o con correo y contraseña.

Escribes un tema, una pregunta o un enlace. GPT investiga el tema en la web,
escribe el texto de cada lámina y elige el diseño. El estudio dibuja la pieza
y genera la portada con IA. Después ajustas lo que quieras en el editor
(textos, imágenes, colores, orden de las láminas) y la descargas en PNG o ZIP.

Es un proyecto hermano de **polyedro-editorial**: usa la misma base de datos,
el mismo motor de carruseles y el mismo editor. Una pieza creada aquí también
se puede abrir allí.

---

## Cómo se usa

1. **Entra con tu cuenta.** Puedes usar Google o tu correo. Cada cuenta tiene su
   propia galería y su tope diario.
2. **Escribe la idea** y elige **Carrusel** (5–7 láminas) o **Imagen** (una
   sola pieza). Si quieres, abre *Estilo y colores* para elegir uno de los 4
   estilos o tus propios colores; si no, la IA decide.
3. **Pulsa Generar.** La IA investiga (~30 s) y dirige el arte (~1–2 min).
4. **Edita.** Se abre el editor por capas mientras se generan las imágenes de
   cada lámina. Cambia
   textos, imágenes, el orden de las láminas o añade láminas nuevas.
5. **Descarga** las láminas a doble resolución, o copia el texto para la
   publicación (gancho, descripción y llamada a la acción).

Todo lo que creas queda en tu galería. La **biblioteca** pública muestra las
piezas hechas antes de que hubiera cuentas, solo para leer.

## Cómo funciona por dentro

```
Navegador (Angular, Netlify)                 Supabase de Polyedro
┌───────────────────────────┐   sesión     ┌──────────────────────────────┐
│ 1. Abre el sitio          │────────────▶ │ Edge Function img-openai     │
│    con tu cuenta          │ ◀─────────── │  · comprueba tu sesión y     │
│                           │              │    el tope de tu cuenta      │
│ 2. Idea + formato         │─"research"─▶ │  · GPT + búsqueda web →      │
│                           │ ◀── brief ───│    brief con datos y fuentes │
│                           │──"direct"──▶ │  · GPT director de arte →    │
│                           │ ◀─ diseño ───│    concepto, paleta, capas   │
│    (ambos en segundo plano: la web consulta con "job")                │
│ 3. Compone capas y guarda │────────────▶ │ Tablas editorial_outputs     │
│ 4. Editor: genera cada    │─"creative"─▶ │  · gpt-image → fondos,       │
│    imagen de las láminas  │ ◀── PNG ─────│    objetos, fotos            │
│ 5. Guarda la imagen       │────────────▶ │ Storage (assets)             │
└───────────────────────────┘              └──────────────────────────────┘
                                                      │
                                              API de OpenAI (la clave
                                              solo vive en la función)
```

- **No hay recetas.** Cada pieza pasa por dos pasos de IA:
  1. **Investigación** (`research`): búsqueda web, datos con fuente, ángulo,
     comparaciones y referencias visuales del tema.
  2. **Dirección de arte** (`direct`): con ese brief, la IA decide el concepto,
     una paleta propia del tema, la pareja tipográfica (22 familias), el
     estilo de imagen y, lámina por lámina, cada capa en % del lienzo:
     textos (tamaño, peso, color, rotación, resaltes, paneles), imágenes
     (fondos, objetos recortados, fotos, ilustraciones), formas, flechas e
     íconos. Cada vez se sortean direcciones de estilo para no repetir.
  La función valida la respuesta (`director.ts`): contraste, fuentes válidas,
  límite de imágenes y capas.
- **Modelos:** la función detecta en la cuenta el modelo de texto más nuevo
  (la variante de más razonamiento para dirigir y la eficiente para investigar)
  y el mejor de imágenes (`gpt-image-2.6-sunburst` hoy). Se pueden fijar con
  `OPENAI_TEXT_MODEL` y `OPENAI_IMAGE_MODEL`.
- **La web compone** las capas editables (`director-compose.ts`): mide el texto
  para que quepa en su caja, carga las fuentes de Google bajo demanda, pone
  sombra al texto sobre fotos y deja huecos para las imágenes, que el editor
  genera de 3 en 3 y coloca en su sitio.
- **La clave de OpenAI nunca llega al navegador**: solo la Edge Function la
  conoce.

### Cuentas y tope de gasto

La función solo genera si la petición trae la sesión de una cuenta. Sin sesión
responde 401. Cada persona tiene un perfil en `img_profiles` con su rol, sus
topes y la opción de bloquearla. Los topes no se pueden cambiar desde el
navegador.

| Límite diario | Por defecto | Dónde se cambia |
|---|---|---|
| Ideas por cuenta | 20 | `img_profiles.daily_ideas` |
| Imágenes por cuenta | 12 | `img_profiles.daily_images` |
| Ideas de todo el sitio | 500 | `POLYEDRO_IMG_DAILY_IDEAS` |
| Imágenes de todo el sitio | 1000 | `POLYEDRO_IMG_DAILY_IMAGES` |

Una pieza gasta 2 ideas (investigar y dirigir). Costo aproximado: el texto,
~US$0.05–0.20 por pieza; cada imagen en calidad máxima, ~US$0.17–0.25. Un
carrusel con 5–8 imágenes ronda US$1–2.

## Estructura del repo

| Ruta | Qué hay |
|---|---|
| `apps/web` | La web en Angular 20. Lo propio de este proyecto está en `src/app/features/studio` (portada, editor, servicios de OpenAI) y en `src/app/core/account.service.ts` (cuentas). El resto viene de polyedro-editorial. |
| `supabase/functions/img-openai` | La Edge Function: `index.ts` (operaciones), `director.ts` (prompts de investigación y dirección, y validación del diseño), `budget.ts` (topes diarios). |
| `packages/contracts` | Tipos compartidos, copiados de polyedro-editorial. |
| `scripts/` | `generate-runtime-config.mjs` (configuración pública de la web) y `sync-from-editorial.sh` (traer cambios de polyedro-editorial). |
| `.github/workflows/deploy.yml` | Despliegue automático. |

### Operaciones de la función `img-openai`

| `operation` | Qué hace | Gasta tope |
|---|---|---|
| `usage` | Cuánto se ha gastado hoy. | No |
| `research` | Lanza la investigación web de la idea; devuelve `job`. | 1 idea |
| `direct` | Lanza la dirección de arte con el brief (`format`, `style`, `palette` opcionales); devuelve `job`. | 1 idea |
| `job` | Consulta un trabajo (`job`, `step`); al terminar devuelve el brief o el diseño validado. | No |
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
