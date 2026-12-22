-- Kategoriplade: hvert spørgsmål i en 'board'-runde er ét felt med sit eget kategorinavn.
alter table public.questions add column if not exists category text not null default '';
