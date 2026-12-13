# img-r2 · guardar las imágenes nuevas en Cloudflare R2 (opcional)

R2 da **10 GB gratis y las descargas no cuestan nada** (Supabase gratis: 1 GB de
almacenamiento y 5 GB de descargas al mes). Mientras no hagas estos pasos, esta
función responde `enabled: false` y la app sigue guardando todo en Supabase,
exactamente como ahora.

Cuando la enciendas:

- Las imágenes **nuevas** (arte IA, recortes, portadas) se suben a R2 y en la base
  quedan con la ruta `r2:<usuario>/<proyecto>/<id>.webp`.
- Las imágenes **viejas** siguen en Supabase y se leen de allí. No hay que migrar nada.
- Las miniaturas de la galería y la galería pública siguen en Supabase (pesan poco y
  además el navegador ya las guarda en su caché).

## Pasos

1. **Cuenta de Cloudflare.** Crea una cuenta gratis en <https://dash.cloudflare.com>
   y entra en **R2 Object Storage**. Para activar R2, Cloudflare puede pedir una
   tarjeta aunque no cobre nada dentro del plan gratis.

2. **Bucket.** *Create bucket* → nombre `polyedro-img` (o el que quieras) →
   ubicación automática.

3. **CORS del bucket** (el navegador sube y descarga directo de R2).
   Bucket → *Settings* → *CORS Policy* → *Add CORS policy* y pega:

   ```json
   [
     {
       "AllowedOrigins": ["https://polyedro-img.netlify.app", "http://localhost:3002", "http://127.0.0.1:3002"],
       "AllowedMethods": ["GET", "PUT", "HEAD"],
       "AllowedHeaders": ["Content-Type", "Cache-Control"],
       "MaxAgeSeconds": 3600
     }
   ]
   ```

4. **Llaves de acceso.** R2 → *Manage R2 API Tokens* → *Create API token* →
   permiso **Object Read & Write**, solo para ese bucket. Copia el
   **Access Key ID** y el **Secret Access Key** (el secreto solo se muestra una vez).
   El **Account ID** aparece en la portada de R2.

5. **Secretos en Supabase.** Supabase → tu proyecto → *Edge Functions* → *Secrets*
   y añade:

   | Nombre | Valor |
   | --- | --- |
   | `R2_ACCOUNT_ID` | el Account ID |
   | `R2_ACCESS_KEY_ID` | el Access Key ID |
   | `R2_SECRET_ACCESS_KEY` | el Secret Access Key |
   | `R2_BUCKET` | `polyedro-img` |

   O desde la terminal:

   ```bash
   supabase secrets set --project-ref <ref> R2_ACCOUNT_ID=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... R2_BUCKET=polyedro-img
   ```

6. **Desplegar la función.** Se despliega sola al hacer push a `main`
   (`.github/workflows/deploy.yml`). A mano:

   ```bash
   supabase functions deploy img-r2 --project-ref <ref> --no-verify-jwt
   ```

7. **Comprobar.** Abre la app (si estaba abierta, cierra y abre la pestaña: el
   estado se recuerda 30 minutos), genera una imagen y mira en el panel de red un
   `PUT` a `…r2.cloudflarestorage.com`. En la tabla `editorial_assets` la fila nueva
   tendrá `storage_path` empezando por `r2:`.

## Opcional: lectura pública por la CDN de Cloudflare

Sin esto, cada imagen se lee con un enlace firmado de 24 h (va bien: la app guarda
cada imagen en el navegador y casi nunca la vuelve a pedir). Si conectas un dominio
propio al bucket (*Settings* → *Custom Domains*), añade el secreto
`R2_PUBLIC_URL=https://img.tudominio.com` y la app usará esos enlaces directos.
Ojo: así cualquiera con el enlace puede ver la imagen. El subdominio `r2.dev` vale
para probar, pero Cloudflare le pone límite de velocidad y no lo recomienda para uso real.

## Apagar

Añade el secreto `R2_UPLOADS=off`: las subidas nuevas vuelven a Supabase y las
imágenes que ya están en R2 se siguen leyendo. **No borres** los secretos `R2_*` ni el
bucket mientras haya filas con `r2:`, o esas imágenes dejarán de verse.

## A tener en cuenta

- polyedro-editorial usa la misma base. Si alguna vez lee estas imágenes de
  `editorial_assets`, no entenderá las rutas `r2:`.
- La función solo firma rutas que empiezan por el id del usuario y solo imágenes
  (webp, jpeg, png, gif, avif, svg). El enlace de subida dura 10 minutos y no limita
  el tamaño del archivo.
- El plan gratis de R2 también incluye 1 millón de subidas y 10 millones de lecturas
  al mes; para un solo estudio sobra.
