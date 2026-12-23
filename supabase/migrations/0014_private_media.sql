-- Private filer (fx finalevideoen). Bucketen er ikke offentlig: kun showets ejer kan hente,
-- uploade og slette. Skærmen får et link fra kontrolpanelet, der udløber efter få minutter.
-- Filerne ligger i en mappe med showets id: <show_id>/<navn>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('privat', 'privat', false, 52428800, array['video/*'])
on conflict (id) do update set public = false;

drop policy if exists "privat owner" on storage.objects;
create policy "privat owner" on storage.objects for all to authenticated
  using (bucket_id = 'privat' and public.is_show_owner((storage.foldername(name))[1]))
  with check (bucket_id = 'privat' and public.is_show_owner((storage.foldername(name))[1]));
