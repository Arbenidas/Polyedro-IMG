-- Las imágenes guardadas en Cloudflare R2 (función img-r2) llevan la ruta `r2:<owner_id>/...`.
-- Se mantiene la protección: cada fila solo puede apuntar a rutas bajo el id de su dueño.
alter table public.editorial_assets drop constraint editorial_assets_storage_path_check;
alter table public.editorial_assets add constraint editorial_assets_storage_path_check
  check (storage_path like (owner_id::text || '/%') or storage_path like ('r2:' || owner_id::text || '/%'));
