-- Privasi profil (27 Des 2026)
-- Sebelumnya semua profil, termasuk nama tampilan dan bio klien, bisa dibaca siapa pun.
-- Sekarang satu baris profil hanya bisa dibaca oleh:
--   1) pemiliknya;
--   2) admin (sesi aal2, lihat private.is_admin);
--   3) siapa pun, bila pemiliknya artist dengan minimal satu jasa aktif (nama tampil di katalog);
--   4) lawan transaksinya, yaitu klien dan artist pada pesanan yang sama.
-- Dasar: UU 27/2022 (pembatasan pemrosesan) dan parameter DP02 Kepmen Komdigi 219/2026.

-- Security definer supaya pengecekan tidak memicu RLS services dan orders secara berantai.
create or replace function private.can_view_profile(p_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
      select 1 from public.services s where s.artist_id = p_id and s.is_active
    )
    or (
      (select private.aal_ok())
      and exists (
        select 1 from public.orders o
        where (o.client_id = p_id and o.artist_id = (select auth.uid()))
           or (o.artist_id = p_id and o.client_id = (select auth.uid()))
      )
    );
$$;
revoke execute on function private.can_view_profile(uuid) from public;
grant execute on function private.can_view_profile(uuid) to anon, authenticated, service_role;

drop policy if exists "profiles dibaca semua" on public.profiles;
create policy "profil dibaca seperlunya" on public.profiles
  for select
  using (
    id = (select auth.uid())
    or (select private.is_admin())
    or private.can_view_profile(id)
  );
