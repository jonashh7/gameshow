-- Lydstyrke på baggrundsmusikken (0-100).
alter table public.live_state add column if not exists music_volume int not null default 50 check (music_volume between 0 and 100);
