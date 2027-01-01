-- Flere quizzer på samme side: lås en quiz, vælg den aktive, kopiér en quiz, og gem resultater.
-- Kun tilføjelser. Den gamle udgave af siden virker stadig, mens den nye lægges op.

alter table public.shows add column if not exists locked boolean not null default false;
-- Sidste tekst i vinderfejringen.
alter table public.shows add column if not exists end_text text not null default 'Godt nytår!';

-- ---------- Lås ----------
-- En låst quiz kan hverken ændres, nulstilles eller slettes, heller ikke fra et gammelt vindue.
-- Det eneste, der kan lade sig gøre, er at låse den op.

create or replace function public.guard_locked_show()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if tg_op <> 'INSERT' and exists (select 1 from public.shows where id = old.show_id and locked) then
    raise exception 'Quizzen er låst';
  end if;
  if tg_op <> 'DELETE' and exists (select 1 from public.shows where id = new.show_id and locked) then
    raise exception 'Quizzen er låst';
  end if;
  return case when tg_op = 'DELETE' then old else new end;
end
$$;

create or replace function public.guard_locked_show_row()
returns trigger
language plpgsql set search_path = ''
as $$
begin
  if old.locked and (tg_op = 'DELETE' or new.locked) then raise exception 'Quizzen er låst'; end if;
  return case when tg_op = 'DELETE' then old else new end;
end
$$;
revoke all on function public.guard_locked_show() from public, anon, authenticated;
revoke all on function public.guard_locked_show_row() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['teams', 'score_events', 'live_state', 'rounds', 'questions'] loop
    execute format('drop trigger if exists guard_locked on public.%I', t);
    execute format('create trigger guard_locked before insert or update or delete on public.%I for each row execute function public.guard_locked_show()', t);
  end loop;
end $$;
drop trigger if exists guard_locked on public.shows;
create trigger guard_locked before update or delete on public.shows for each row execute function public.guard_locked_show_row();

-- ---------- Den aktive quiz ----------
-- /tv, /vaert og /svar følger den. Én række, som kun ejeren kan rette.

create table if not exists public.site (
  id           boolean primary key default true check (id),
  owner_id     uuid not null references auth.users(id) on delete cascade,
  active_show  text not null references public.shows(id)
);
alter table public.site enable row level security;
drop policy if exists "site read"   on public.site;
drop policy if exists "site update" on public.site;
create policy "site read" on public.site for select using (true);
create policy "site update" on public.site for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()) and public.is_show_owner(active_show));
revoke all on public.site from anon, authenticated;
grant select on public.site to anon, authenticated;
grant update (active_show) on public.site to authenticated;
insert into public.site (owner_id, active_show)
  select owner_id, id from public.shows where id = 'nytaar-2026'
  on conflict (id) do nothing;

-- ---------- Gemte resultater ----------
-- Et resultat er et billede af stillingen, så det overlever, at quizzen genstartes.
-- started_at er aftenens første point: gemmes den samme aften igen, erstattes den.

create table if not exists public.results (
  id          uuid primary key default gen_random_uuid(),
  show_id     text not null references public.shows(id),
  title       text not null,
  started_at  timestamptz not null,
  teams       jsonb not null,
  history     jsonb not null default '[]'::jsonb,
  saved_at    timestamptz not null default now(),
  unique (show_id, started_at)
);
alter table public.results enable row level security;
drop policy if exists "results owner" on public.results;
create policy "results owner" on public.results for all to authenticated
  using (public.is_show_owner(show_id)) with check (public.is_show_owner(show_id));
revoke all on public.results from anon, authenticated;
grant select, insert, update, delete on public.results to authenticated;

-- ---------- Kopiér quiz ----------
-- Runder og spørgsmål følger med, men ikke hold, point eller brugte felter. Alt eller intet.
-- Svaret er de gamle og nye spørgsmål, så sangfilerne på computeren kan følge med.

create or replace function public.copy_show(p_from text, p_to text, p_name text)
returns table (old_id uuid, new_id uuid)
language plpgsql security invoker set search_path = ''
as $$
declare
  v_rounds    jsonb;
  v_questions jsonb;
begin
  if not public.is_show_owner(p_from) then raise exception 'Quizzen findes ikke.'; end if;

  insert into public.shows (id, name, subtitle, end_text)
    select p_to, p_name, s.subtitle, s.end_text from public.shows s where s.id = p_from;
  insert into public.live_state (show_id, default_points, music_off, music_volume)
    select p_to, l.default_points, l.music_off, l.music_volume from public.live_state l where l.show_id = p_from;
  if not found then insert into public.live_state (show_id) values (p_to); end if;

  select coalesce(jsonb_object_agg(r.id, gen_random_uuid()), '{}') into v_rounds from public.rounds r where r.show_id = p_from;
  select coalesce(jsonb_object_agg(q.id, gen_random_uuid()), '{}') into v_questions from public.questions q where q.show_id = p_from;

  insert into public.rounds (id, show_id, sort, kind, title, subtitle, enabled, default_points, powerups_allowed, config)
    select (v_rounds ->> r.id::text)::uuid, p_to, r.sort, r.kind, r.title, r.subtitle, r.enabled, r.default_points, r.powerups_allowed, r.config - 'used' - 'turn'
    from public.rounds r where r.show_id = p_from;
  insert into public.questions (id, show_id, round_id, sort, category, prompt, media, clues, zoom, answer, notes, points, phone_answer)
    select (v_questions ->> q.id::text)::uuid, p_to, (v_rounds ->> q.round_id::text)::uuid, q.sort, q.category, q.prompt, q.media, q.clues, q.zoom, q.answer, q.notes, q.points, q.phone_answer
    from public.questions q where q.show_id = p_from;

  return query select k::uuid, v::uuid from jsonb_each_text(v_questions) as e(k, v);
end
$$;
revoke all on function public.copy_show(text, text, text) from public, anon;
grant execute on function public.copy_show(text, text, text) to authenticated;
