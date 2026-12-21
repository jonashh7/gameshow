-- Intro: tidspunkt hvor introen blev startet, så skærmen kan afspille fra den rigtige position.
alter table public.live_state add column if not exists intro_started_at bigint;
