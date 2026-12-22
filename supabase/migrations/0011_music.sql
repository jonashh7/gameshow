-- Hosten kan slå baggrundsmusikken fra.
alter table public.live_state add column if not exists music_off boolean not null default false;
