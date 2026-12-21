-- Trin 1: shows, hold, point (append-only) og live-tilstand.
-- Kør hele filen i Supabase → SQL Editor → New query → Run.

-- ---------- Tabeller ----------

create table if not exists public.shows (
  id          text primary key check (id ~ '^[a-z0-9-]{3,40}$'),
  name        text not null,
  owner_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now()
);

create table if not exists public.teams (
  id          uuid primary key default gen_random_uuid(),
  show_id     text not null references public.shows(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  color       text not null,
  photo_url   text,
  sort        int  not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists teams_show_idx on public.teams(show_id);

-- Point er hændelser. Scoren er summen af delta. Fortryd = ny hændelse med undo_of.
create table if not exists public.score_events (
  id          uuid primary key default gen_random_uuid(),
  show_id     text not null references public.shows(id) on delete cascade,
  team_id     uuid not null references public.teams(id) on delete cascade,
  delta       int  not null,
  reason      text not null default '',
  undo_of     uuid references public.score_events(id) on delete cascade,
  created_at  timestamptz not null default now()
);
create index if not exists score_events_show_idx on public.score_events(show_id, created_at);
-- En hændelse kan kun fortrydes én gang.
create unique index if not exists score_events_undo_once on public.score_events(undo_of) where undo_of is not null;

-- Det, deltagerskærmen viser lige nu. Skrives kun af hosten.
create table if not exists public.live_state (
  show_id        text primary key references public.shows(id) on delete cascade,
  is_live        boolean not null default false,
  scene          text    not null default 'waiting',
  resume_scene   text,
  default_points int     not null default 1,
  version        bigint  not null default 0,
  updated_at     timestamptz not null default now()
);

-- ---------- Adgang (RLS) ----------
-- Alle (også den anonyme deltagerskærm) må LÆSE de offentlige tabeller.
-- Kun showets ejer (hosten, logget ind) må SKRIVE.
-- Svar og noter kommer i en separat tabel i trin 2, som kun hosten kan læse.

create or replace function public.is_show_owner(p_show_id text)
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.shows where id = p_show_id and owner_id = auth.uid())
$$;

alter table public.shows        enable row level security;
alter table public.teams        enable row level security;
alter table public.score_events enable row level security;
alter table public.live_state   enable row level security;

drop policy if exists "shows read"   on public.shows;
drop policy if exists "shows write"  on public.shows;
create policy "shows read"  on public.shows for select using (true);
create policy "shows write" on public.shows for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "teams read"  on public.teams;
drop policy if exists "teams write" on public.teams;
create policy "teams read"  on public.teams for select using (true);
create policy "teams write" on public.teams for all to authenticated
  using (public.is_show_owner(show_id)) with check (public.is_show_owner(show_id));

-- Point: læs, indsæt og slet (nulstil efter øvning). Ingen UPDATE: historikken ændres aldrig.
drop policy if exists "events read"   on public.score_events;
drop policy if exists "events insert" on public.score_events;
drop policy if exists "events delete" on public.score_events;
create policy "events read"   on public.score_events for select using (true);
create policy "events insert" on public.score_events for insert to authenticated
  with check (public.is_show_owner(show_id));
create policy "events delete" on public.score_events for delete to authenticated
  using (public.is_show_owner(show_id));

drop policy if exists "live read"  on public.live_state;
drop policy if exists "live write" on public.live_state;
create policy "live read"  on public.live_state for select using (true);
create policy "live write" on public.live_state for all to authenticated
  using (public.is_show_owner(show_id)) with check (public.is_show_owner(show_id));

-- ---------- Realtime ----------
do $$
begin
  begin alter publication supabase_realtime add table public.teams;        exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.score_events; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table public.live_state;   exception when duplicate_object then null; end;
end $$;
