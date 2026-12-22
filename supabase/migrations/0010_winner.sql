-- Vinderfejringen: tidspunkt hvor den blev startet, så skærmen ved, om den skal spille optakten.
alter table public.live_state add column if not exists winner_at bigint;
