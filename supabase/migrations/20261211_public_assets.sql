-- Galería pública de assets generados o mejorados con IA (stickers, recortes, logos, ilustraciones).
-- Permite que cualquier usuario busque y reutilice assets creados en Polyedro IMG.

create table if not exists public.public_assets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users (id) on delete set null,
  title text not null,
  prompt text not null default '',
  kind text not null check (kind in ('cutout', 'illustration', 'logo-remix')),
  style text not null default '',
  tags text[] not null default '{}',
  storage_path text not null,
  public_url text not null,
  width integer not null default 1024,
  height integer not null default 1024,
  is_public boolean not null default true,
  use_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists public_assets_created_idx on public.public_assets (created_at desc);
create index if not exists public_assets_kind_idx on public.public_assets (kind);
create index if not exists public_assets_tags_gin on public.public_assets using gin (tags);

alter table public.public_assets enable row level security;

grant select on public.public_assets to anon, authenticated;
grant insert, update, delete on public.public_assets to authenticated;

drop policy if exists "public_assets_select_public" on public.public_assets;
create policy "public_assets_select_public"
  on public.public_assets
  for select
  to anon, authenticated
  using (is_public = true);

drop policy if exists "public_assets_insert_own" on public.public_assets;
create policy "public_assets_insert_own"
  on public.public_assets
  for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

drop policy if exists "public_assets_update_own" on public.public_assets;
create policy "public_assets_update_own"
  on public.public_assets
  for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

drop policy if exists "public_assets_delete_own" on public.public_assets;
create policy "public_assets_delete_own"
  on public.public_assets
  for delete
  to authenticated
  using ((select auth.uid()) = owner_id);

-- Bucket público para servir los assets de la galería compartida.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('public-assets', 'public-assets', true, 8388608, array['image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "public_assets_storage_read" on storage.objects;
create policy "public_assets_storage_read"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'public-assets');

drop policy if exists "public_assets_storage_insert" on storage.objects;
create policy "public_assets_storage_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'public-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "public_assets_storage_delete" on storage.objects;
create policy "public_assets_storage_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'public-assets'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
