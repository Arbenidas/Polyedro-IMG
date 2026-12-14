-- Polyedro IMG · modo admin (fase 3 y 4).
-- Usuarios y topes, uso por día, piezas ocultas de la biblioteca y taller de prompts.
-- La base es compartida con polyedro-editorial: solo se añade, nunca se quita.

-- ── Taller de prompts ────────────────────────────────────────────────────────
-- Los prompts originales viven en el código de la función img-openai; aquí solo
-- quedan los que un admin cambió. Borrar la fila = volver al original.
create table if not exists public.img_prompts (
  key text primary key check (char_length(key) between 3 and 80),
  body text not null check (char_length(body) between 1 and 12000),
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

create table if not exists public.img_prompt_versions (
  id bigserial primary key,
  key text not null,
  body text,                       -- null: se restauró el original
  created_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);
create index if not exists img_prompt_versions_key_idx on public.img_prompt_versions (key, created_at desc);

alter table public.img_prompts enable row level security;
alter table public.img_prompt_versions enable row level security;
revoke all on public.img_prompts, public.img_prompt_versions from anon, authenticated;
grant select, insert, update, delete on public.img_prompts to authenticated;
grant select on public.img_prompt_versions to authenticated;

drop policy if exists "img_prompts_admin" on public.img_prompts;
create policy "img_prompts_admin" on public.img_prompts for all to authenticated
  using (public.img_is_admin(auth.uid())) with check (public.img_is_admin(auth.uid()));
drop policy if exists "img_prompt_versions_admin" on public.img_prompt_versions;
create policy "img_prompt_versions_admin" on public.img_prompt_versions for select to authenticated
  using (public.img_is_admin(auth.uid()));

-- Cada cambio queda en el historial.
create or replace function public.img_prompts_log() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    insert into public.img_prompt_versions (key, body, created_by) values (old.key, null, auth.uid());
    return old;
  end if;
  new.updated_at := now();
  new.updated_by := auth.uid();
  insert into public.img_prompt_versions (key, body, created_by) values (new.key, new.body, auth.uid());
  return new;
end $$;
drop trigger if exists img_prompts_log on public.img_prompts;
create trigger img_prompts_log before insert or update or delete on public.img_prompts
  for each row execute function public.img_prompts_log();

-- ── Estilos propios creados desde el admin (borrador → probar → producción) ──
create table if not exists public.img_custom_styles (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9-]{1,48}$'),
  label text not null check (char_length(label) between 2 and 60),
  detail text not null default '' check (char_length(detail) <= 140),
  prompt text not null check (char_length(prompt) between 10 and 6000),
  rules text not null default '' check (char_length(rules) <= 4000),
  swatch text not null default 'linear-gradient(135deg,#f5f2eb 55%,#e85527 55%)',
  preview_url text,
  profiles text[] not null default array['personal', 'tech', 'product']::text[],
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users(id) on delete set null
);

alter table public.img_custom_styles enable row level security;
revoke all on public.img_custom_styles from anon, authenticated;
grant select on public.img_custom_styles to authenticated;
grant insert, update, delete on public.img_custom_styles to authenticated;

drop policy if exists "img_custom_styles_read" on public.img_custom_styles;
create policy "img_custom_styles_read" on public.img_custom_styles for select to authenticated
  using (published = true or public.img_is_admin(auth.uid()));
drop policy if exists "img_custom_styles_admin_write" on public.img_custom_styles;
create policy "img_custom_styles_admin_write" on public.img_custom_styles for insert to authenticated
  with check (public.img_is_admin(auth.uid()));
drop policy if exists "img_custom_styles_admin_update" on public.img_custom_styles;
create policy "img_custom_styles_admin_update" on public.img_custom_styles for update to authenticated
  using (public.img_is_admin(auth.uid())) with check (public.img_is_admin(auth.uid()));
drop policy if exists "img_custom_styles_admin_delete" on public.img_custom_styles;
create policy "img_custom_styles_admin_delete" on public.img_custom_styles for delete to authenticated
  using (public.img_is_admin(auth.uid()));

create or replace function public.img_custom_styles_touch() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' and new.created_by is null then new.created_by := auth.uid(); end if;
  return new;
end $$;
drop trigger if exists img_custom_styles_touch on public.img_custom_styles;
create trigger img_custom_styles_touch before insert or update on public.img_custom_styles
  for each row execute function public.img_custom_styles_touch();

-- ── Biblioteca: piezas ocultas ───────────────────────────────────────────────
create table if not exists public.img_library_hidden (
  output_id uuid primary key references public.editorial_outputs(id) on delete cascade,
  hidden_at timestamptz not null default now(),
  hidden_by uuid references auth.users(id) on delete set null
);
alter table public.img_library_hidden enable row level security;
revoke all on public.img_library_hidden from anon, authenticated;
grant select, insert, delete on public.img_library_hidden to authenticated;
drop policy if exists "img_library_hidden_read" on public.img_library_hidden;
create policy "img_library_hidden_read" on public.img_library_hidden for select to authenticated using (true);
drop policy if exists "img_library_hidden_write" on public.img_library_hidden;
create policy "img_library_hidden_write" on public.img_library_hidden for insert to authenticated
  with check (public.img_is_admin(auth.uid()));
drop policy if exists "img_library_hidden_delete" on public.img_library_hidden;
create policy "img_library_hidden_delete" on public.img_library_hidden for delete to authenticated
  using (public.img_is_admin(auth.uid()));

-- ── Usuarios, topes y uso (solo admin) ───────────────────────────────────────
create or replace function public.img_admin_users()
returns table (
  user_id uuid, email text, display_name text, avatar_url text, provider text,
  role text, daily_images int, daily_ideas int, blocked boolean, is_library boolean,
  created_at timestamptz, last_seen_at timestamptz,
  images_today int, ideas_today int, images_30d int, ideas_30d int, pieces int
)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.img_is_admin(auth.uid()) then raise exception 'img_forbidden'; end if;
  return query
  select u.id, u.email::text,
    coalesce(p.display_name, u.raw_user_meta_data->>'full_name', u.raw_user_meta_data->>'name'),
    coalesce(p.avatar_url, u.raw_user_meta_data->>'avatar_url'),
    coalesce(u.raw_app_meta_data->>'provider', 'email'),
    coalesce(p.role, 'member'), coalesce(p.daily_images, 12), coalesce(p.daily_ideas, 20),
    coalesce(p.blocked, false), public.img_is_library(u.id),
    u.created_at, coalesce(p.last_seen_at, u.last_sign_in_at),
    coalesce((select x.images from public.img_usage x where x.user_id = u.id and x.day = current_date), 0),
    coalesce((select x.ideas from public.img_usage x where x.user_id = u.id and x.day = current_date), 0),
    coalesce((select sum(x.images)::int from public.img_usage x where x.user_id = u.id and x.day > current_date - 30), 0),
    coalesce((select sum(x.ideas)::int from public.img_usage x where x.user_id = u.id and x.day > current_date - 30), 0),
    (select count(*)::int from public.editorial_outputs o where o.owner_id = u.id and o.kind = 'social')
  from auth.users u
  left join public.img_profiles p on p.user_id = u.id
  where not coalesce(u.is_anonymous, false)
  order by coalesce(p.last_seen_at, u.last_sign_in_at) desc nulls last;
end $$;

create or replace function public.img_admin_set_user(
  p_user uuid, p_role text, p_daily_images int, p_daily_ideas int, p_blocked boolean
) returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.img_is_admin(auth.uid()) then raise exception 'img_forbidden'; end if;
  if p_role not in ('member', 'admin') then raise exception 'img_invalid_role'; end if;
  if p_daily_images < 0 or p_daily_images > 1000 or p_daily_ideas < 0 or p_daily_ideas > 1000 then raise exception 'img_invalid_limit'; end if;
  if p_user = auth.uid() and (p_role <> 'admin' or p_blocked) then raise exception 'img_self_lockout'; end if;
  insert into public.img_profiles (user_id, role, daily_images, daily_ideas, blocked)
  values (p_user, p_role, p_daily_images, p_daily_ideas, p_blocked)
  on conflict (user_id) do update set role = excluded.role, daily_images = excluded.daily_images,
    daily_ideas = excluded.daily_ideas, blocked = excluded.blocked;
end $$;

create or replace function public.img_admin_usage(p_days int default 30)
returns table (day date, images int, ideas int, people int)
language plpgsql stable security definer set search_path = public as $$
begin
  if not public.img_is_admin(auth.uid()) then raise exception 'img_forbidden'; end if;
  return query
  select d::date, coalesce(sum(x.images), 0)::int, coalesce(sum(x.ideas), 0)::int, count(x.user_id)::int
  from generate_series(current_date - (least(greatest(p_days, 1), 120) - 1), current_date, interval '1 day') d
  left join public.img_usage x on x.day = d::date
  group by d order by d;
end $$;

revoke all on function public.img_admin_users() from public, anon;
revoke all on function public.img_admin_set_user(uuid, text, int, int, boolean) from public, anon;
revoke all on function public.img_admin_usage(int) from public, anon;
grant execute on function public.img_admin_users() to authenticated;
grant execute on function public.img_admin_set_user(uuid, text, int, int, boolean) to authenticated;
grant execute on function public.img_admin_usage(int) to authenticated;
