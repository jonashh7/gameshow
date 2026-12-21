-- Trin 2: runder, spørgsmål (med svar og noter) og medier.
-- Kør hele filen i Supabase → SQL Editor → New query → Run.
--
-- Runder og spørgsmål kan KUN læses af showets ejer (hosten). Deltagerskærmen er anonym
-- og ser kun det, hosten publicerer i live_state.content. Så kan svar og kommende
-- spørgsmål ikke vises ved en fejl.

alter table public.live_state add column if not exists content jsonb;
alter table public.shows add column if not exists subtitle text not null default '';

create table if not exists public.rounds (
  id                uuid primary key default gen_random_uuid(),
  show_id           text not null references public.shows(id) on delete cascade,
  sort              int  not null default 0,
  kind              text not null check (kind in ('sequence', 'timer', 'board')),
  title             text not null default '',
  subtitle          text not null default '',
  enabled           boolean not null default true,
  default_points    int  not null default 1,
  powerups_allowed  boolean not null default true,
  config            jsonb not null default '{}'::jsonb,
  updated_at        timestamptz not null default now()
);
create index if not exists rounds_show_idx on public.rounds(show_id, sort);

create table if not exists public.questions (
  id          uuid primary key default gen_random_uuid(),
  show_id     text not null references public.shows(id) on delete cascade,
  round_id    uuid not null references public.rounds(id) on delete cascade,
  sort        int  not null default 0,
  prompt      text not null default '',
  media       jsonb,
  clues       jsonb not null default '[]'::jsonb,
  zoom        jsonb,
  answer      text not null default '',
  notes       text not null default '',
  points      int,
  updated_at  timestamptz not null default now()
);
create index if not exists questions_round_idx on public.questions(round_id, sort);

alter table public.rounds    enable row level security;
alter table public.questions enable row level security;

drop policy if exists "rounds owner"    on public.rounds;
drop policy if exists "questions owner" on public.questions;
create policy "rounds owner" on public.rounds for all to authenticated
  using (public.is_show_owner(show_id)) with check (public.is_show_owner(show_id));
create policy "questions owner" on public.questions for all to authenticated
  using (public.is_show_owner(show_id)) with check (public.is_show_owner(show_id));

-- Kun indloggede får adgang til tabellerne overhovedet (ingen anon).
grant select, insert, update, delete on public.rounds, public.questions to authenticated;

-- ---------- Medier (billeder, lyd, video) ----------
-- Offentlig læsning, så TV'et kan vise filerne. Filnavne er tilfældige, så de ikke kan gættes.
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do update set public = true;

drop policy if exists "media upload" on storage.objects;
drop policy if exists "media update" on storage.objects;
drop policy if exists "media delete" on storage.objects;
create policy "media upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'media');
create policy "media update" on storage.objects for update to authenticated
  using (bucket_id = 'media');
create policy "media delete" on storage.objects for delete to authenticated
  using (bucket_id = 'media');

-- Showets titel og undertitel.
update public.shows
set name = 'Jonas''s store nytårs quiz 2026', subtitle = 'elsker alle Rasmus?'
where id = 'nytaar-2026';
