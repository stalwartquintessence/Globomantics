-- Globomantics: house inquiries, stored in your Supabase project.
--
-- Visitors can only *submit* an inquiry, through submit_inquiry(): it
-- validates the fields, drops bot submissions (honeypot) and limits how
-- many can arrive per minute and per day. Visitors can never read
-- inquiries. Only accounts listed in public.admins can read, mark as read,
-- archive or delete them, from the site's /admin page.
--
-- Run this once in your project's SQL editor (Dashboard → SQL Editor →
-- New query → paste → Run). It is safe to run again.

-- ── Tables ────────────────────────────────────────────────────────────

create table if not exists public.inquiries (
  id            uuid primary key default gen_random_uuid(),
  created_at    timestamptz not null default now(),
  name          text not null check (char_length(name) between 1 and 100),
  email         text not null check (char_length(email) <= 254),
  message       text not null default '' check (char_length(message) <= 2000),
  house_id      integer,
  house_address text check (char_length(house_address) <= 200),
  page          text check (char_length(page) <= 300),
  read_at       timestamptz,
  archived_at   timestamptz
);

create index if not exists inquiries_created_at_idx on public.inquiries (created_at desc);

-- Who may use the inbox. Add yourself after creating your login (see the
-- setup guide): insert into public.admins (user_id) select id from
-- auth.users where email = 'you@example.com';
create table if not exists public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

alter table public.inquiries enable row level security;
alter table public.admins enable row level security;

-- ── Who can do what ───────────────────────────────────────────────────

-- Start from nothing, then grant exactly what's needed.
revoke all on public.inquiries from anon, authenticated;
revoke all on public.admins from anon, authenticated;

-- Signed-in users may try these; row-level security below decides which
-- rows (none, unless they're an admin). Admins can only change the read
-- and archived markers, never what a visitor wrote.
grant select, delete on public.inquiries to authenticated;
grant update (read_at, archived_at) on public.inquiries to authenticated;
grant select on public.admins to authenticated;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.admins where user_id = (select auth.uid()));
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "Admins read inquiries" on public.inquiries;
create policy "Admins read inquiries" on public.inquiries
  for select to authenticated using ((select public.is_admin()));

drop policy if exists "Admins update inquiries" on public.inquiries;
create policy "Admins update inquiries" on public.inquiries
  for update to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

drop policy if exists "Admins delete inquiries" on public.inquiries;
create policy "Admins delete inquiries" on public.inquiries
  for delete to authenticated using ((select public.is_admin()));

drop policy if exists "Users see their own admin row" on public.admins;
create policy "Users see their own admin row" on public.admins
  for select to authenticated using (user_id = (select auth.uid()));

-- ── The one way in for visitors ───────────────────────────────────────

create or replace function public.submit_inquiry(
  p_name          text,
  p_email         text,
  p_message       text    default '',
  p_house_id      integer default null,
  p_house_address text    default null,
  p_page          text    default null,
  p_website       text    default null   -- honeypot: people leave it empty
)
returns json
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean_name  text := left(btrim(coalesce(p_name, '')), 100);
  clean_email text := left(btrim(coalesce(p_email, '')), 254);
begin
  -- Bots fill in every field. Pretend it worked so they don't adapt.
  if coalesce(p_website, '') <> '' then
    return json_build_object('ok', true);
  end if;

  if clean_name = '' or clean_email !~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    return json_build_object('ok', false, 'error', 'invalid');
  end if;

  -- Caps, so a flood of requests can't fill the database.
  if (select count(*) from public.inquiries where created_at > now() - interval '1 minute') >= 10
     or (select count(*) from public.inquiries where created_at > now() - interval '1 day') >= 500 then
    return json_build_object('ok', false, 'error', 'busy');
  end if;

  insert into public.inquiries (name, email, message, house_id, house_address, page)
  values (
    clean_name,
    clean_email,
    left(coalesce(p_message, ''), 2000),
    p_house_id,
    left(p_house_address, 200),
    case when p_page ~ '^https?://' then left(p_page, 300) end
  );

  return json_build_object('ok', true);
end;
$$;

revoke all on function public.submit_inquiry(text, text, text, integer, text, text, text) from public;
grant execute on function public.submit_inquiry(text, text, text, integer, text, text, text) to anon, authenticated;
