-- Hvor langt showet er nået på spillepladen. -1 = ikke begyndt.
alter table public.live_state add column if not exists progress int not null default -1;
