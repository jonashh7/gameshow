-- Tappede tider for introsangens stikord (se src/core/introCues.ts).
alter table public.shows add column if not exists intro_cues jsonb;
