-- Vis en QR-kode ved spørgsmålet, så holdene kan skrive svaret stort på deres egen telefon.
alter table public.questions add column if not exists phone_answer boolean not null default false;
