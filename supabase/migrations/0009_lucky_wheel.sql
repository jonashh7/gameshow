-- Lykkehjulet: hjulets tilstand ligger i live_state, og holdenes vundne power-ups på holdet.
alter table public.live_state add column if not exists wheel jsonb;
alter table public.teams add column if not exists powerups jsonb not null default '{}'::jsonb;
