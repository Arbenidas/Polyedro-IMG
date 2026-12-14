-- Polyedro IMG con cuentas: cada persona entra con la suya (Google o enlace al correo),
-- tiene su galería y su tope diario, y todo lo creado con la antigua cuenta compartida
-- queda como biblioteca pública de solo lectura.
-- Solo añade tablas, funciones y políticas de lectura: polyedro-editorial no pierde nada.

-- ── Perfiles: rol y tope por cuenta ──────────────────────────────────────────
create table if not exists public.img_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text,
  avatar_url text,
  role text not null default 'member' check (role in ('member', 'admin')),
  daily_images integer not null default 12 check (daily_images >= 0),
  daily_ideas integer not null default 20 check (daily_ideas >= 0),
  blocked boolean not null default false,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

alter table public.img_profiles enable row level security;
revoke all on public.img_profiles from anon, authenticated;
grant select on public.img_profiles to authenticated;

create or replace function public.img_is_admin(uid uuid default auth.uid())
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.img_profiles where user_id = uid and role = 'admin' and not blocked);
$$;

drop policy if exists "img_profiles_select" on public.img_profiles;
create policy "img_profiles_select" on public.img_profiles for select to authenticated
  using (user_id = (select auth.uid()) or public.img_is_admin());

-- El perfil se crea al entrar por primera vez (no con un trigger en auth.users,
-- para no tocar el alta de polyedro-editorial). Rol y topes no se cambian desde el navegador.
create or replace function public.img_profile_ensure()
returns public.img_profiles language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid();
  meta jsonb;
  result public.img_profiles;
begin
  if uid is null then raise exception 'Sin sesión'; end if;
  select raw_user_meta_data into meta from auth.users where id = uid;
  insert into public.img_profiles (user_id, display_name, avatar_url)
  values (uid, coalesce(meta->>'full_name', meta->>'name'), meta->>'avatar_url')
  on conflict (user_id) do update set last_seen_at = now(),
    display_name = coalesce(public.img_profiles.display_name, excluded.display_name),
    avatar_url = coalesce(excluded.avatar_url, public.img_profiles.avatar_url)
  returning * into result;
  return result;
end;
$$;
revoke all on function public.img_profile_ensure() from public, anon;
grant execute on function public.img_profile_ensure() to authenticated;

-- ── Uso diario por cuenta ────────────────────────────────────────────────────
create table if not exists public.img_usage (
  user_id uuid not null references auth.users (id) on delete cascade,
  day date not null default (now() at time zone 'utc')::date,
  images integer not null default 0,
  ideas integer not null default 0,
  primary key (user_id, day)
);

alter table public.img_usage enable row level security;
revoke all on public.img_usage from anon, authenticated;
grant select on public.img_usage to authenticated;

drop policy if exists "img_usage_select" on public.img_usage;
create policy "img_usage_select" on public.img_usage for select to authenticated
  using (user_id = (select auth.uid()) or public.img_is_admin());

-- Reserva atómica de una unidad (la llama la función img-openai con la clave de servicio).
-- Devuelve lo que le queda hoy a la cuenta; lanza excepción si está bloqueada o sin cupo.
create or replace function public.img_reserve(p_user uuid, p_kind text)
returns integer language plpgsql security definer set search_path = public as $$
declare
  prof public.img_profiles;
  today date := (now() at time zone 'utc')::date;
  used integer;
  cap integer;
begin
  if p_kind not in ('images', 'ideas') then raise exception 'Tipo no válido'; end if;
  insert into public.img_profiles (user_id) values (p_user) on conflict (user_id) do nothing;
  select * into prof from public.img_profiles where user_id = p_user;
  if prof.blocked then raise exception 'img_blocked'; end if;
  cap := case p_kind when 'images' then prof.daily_images else prof.daily_ideas end;
  insert into public.img_usage (user_id, day) values (p_user, today) on conflict do nothing;
  if p_kind = 'images' then
    update public.img_usage set images = images + 1 where user_id = p_user and day = today and images < cap returning images into used;
  else
    update public.img_usage set ideas = ideas + 1 where user_id = p_user and day = today and ideas < cap returning ideas into used;
  end if;
  if used is null then raise exception 'img_daily_limit'; end if;
  return cap - used;
end;
$$;
revoke all on function public.img_reserve(uuid, text) from public, anon, authenticated;

-- ── Biblioteca pública ───────────────────────────────────────────────────────
create table if not exists public.img_library_owners (
  owner_id uuid primary key references auth.users (id) on delete cascade,
  label text not null default '',
  created_at timestamptz not null default now()
);

alter table public.img_library_owners enable row level security;
revoke all on public.img_library_owners from anon, authenticated;
grant select on public.img_library_owners to authenticated;
drop policy if exists "img_library_owners_select" on public.img_library_owners;
create policy "img_library_owners_select" on public.img_library_owners for select to authenticated using (true);

-- Lo creado con la cuenta compartida de antes es la primera biblioteca.
insert into public.img_library_owners (owner_id, label)
select id, 'Estudio Polyedro' from auth.users where email = 'estudio@polyedro-img.invalid'
on conflict do nothing;

create or replace function public.img_is_library(uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.img_library_owners where owner_id = uid);
$$;

-- Igual, pero con la carpeta de Storage (texto): no falla con carpetas que no sean un id.
create or replace function public.img_is_library_folder(folder text)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.img_library_owners where owner_id::text = folder);
$$;

-- Lectura (solo lectura) de piezas, imágenes y marcas de la biblioteca para cualquier cuenta.
drop policy if exists "img_library_outputs_read" on public.editorial_outputs;
create policy "img_library_outputs_read" on public.editorial_outputs for select to authenticated
  using (public.img_is_library(owner_id));

drop policy if exists "img_library_assets_read" on public.editorial_assets;
create policy "img_library_assets_read" on public.editorial_assets for select to authenticated
  using (public.img_is_library(owner_id));

drop policy if exists "img_library_storage_read" on storage.objects;
create policy "img_library_storage_read" on storage.objects for select to authenticated
  using (bucket_id = 'editorial-assets' and public.img_is_library_folder((storage.foldername(name))[1]));
