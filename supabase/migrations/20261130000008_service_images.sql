-- Gambar contoh karya per jasa (30 Nov 2026)
-- Maks. 3 gambar per jasa, disimpan di bucket publik "service-media" pada folder {artist_id}/.
-- Hanya artist pemilik folder yang bisa mengunggah/menghapus; jasa hanya boleh menunjuk gambar di folder artist itu.

alter table public.services
  add column if not exists image_paths text[] not null default '{}'
  check (cardinality(image_paths) <= 3);

create or replace function public.check_service_images()
returns trigger
language plpgsql set search_path = public
as $$
declare p text;
begin
  foreach p in array new.image_paths loop
    if p !~ ('^' || new.artist_id::text || '/[A-Za-z0-9._-]+$') then
      raise exception 'gambar jasa harus berada di folder artist pemiliknya';
    end if;
  end loop;
  return new;
end;
$$;
revoke execute on function public.check_service_images() from public, anon, authenticated;

create trigger services_check_images
  before insert or update of image_paths, artist_id on public.services
  for each row execute function public.check_service_images();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('service-media', 'service-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update
  set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Bucket publik: gambar dibuka lewat URL publik tanpa kebijakan SELECT (daftar isi bucket tetap tertutup).
create policy "artist unggah gambar jasa" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'service-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'artist')
  );

create policy "artist lihat gambar jasanya" on storage.objects
  for select to authenticated
  using (bucket_id = 'service-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "artist hapus gambar jasa" on storage.objects
  for delete to authenticated
  using (bucket_id = 'service-media' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "mfa: gambar jasa" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'service-media' or (select private.aal_ok()))
  with check (bucket_id <> 'service-media' or (select private.aal_ok()));
