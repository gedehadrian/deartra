-- Keamanan gelombang 2 (30 Nov 2026)
-- 1) Verifikasi dua langkah (TOTP):
--    - admin hanya diakui sebagai admin pada sesi aal2;
--    - pengguna yang sudah mengaktifkan autentikator wajib aal2 untuk membaca/mengubah data pribadinya
--      (pola "enforce for users that have opted in" dari dokumentasi Supabase, kebijakan RESTRICTIVE).
-- 2) Penarikan dana atomik: cek saldo dan pencatatan dalam satu transaksi berkunci per artist,
--    supaya dua permintaan bersamaan tidak bisa menarik saldo yang sama dua kali.
-- 3) File karya: klien hanya bisa membuka pratinjau ber-watermark sampai pesanan disetujui;
--    file asli terbuka setelah status "completed". Tipe file dibatasi (tanpa SVG/HTML).
-- 4) Notifikasi pembayaran: Request-Id yang sama hanya diproses sekali (tolak replay).

-- ===================== 1) MFA =====================
create or replace function private.aal_ok()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
      or not exists (
        select 1 from auth.mfa_factors f
        where f.user_id = (select auth.uid()) and f.status = 'verified'
      );
$$;
revoke execute on function private.aal_ok() from public;
grant execute on function private.aal_ok() to anon, authenticated, service_role;

create or replace function private.is_admin()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select auth.jwt() ->> 'aal'), 'aal1') = 'aal2'
     and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin');
$$;

do $$
declare t text;
begin
  foreach t in array array[
    'orders', 'payments', 'deliverables', 'order_events', 'ledger_entries',
    'withdrawals', 'user_consents', 'complaints', 'payment_events'
  ] loop
    execute format(
      'create policy "mfa: wajib aal2 bila aktif" on public.%I as restrictive for all to authenticated '
      'using ((select private.aal_ok())) with check ((select private.aal_ok()))', t);
  end loop;
end $$;

-- Profil dan jasa tetap bisa dibaca (katalog publik), tetapi perubahan wajib aal2 bila MFA aktif.
create policy "mfa: ubah profil" on public.profiles as restrictive for update to authenticated
  using ((select private.aal_ok())) with check ((select private.aal_ok()));
create policy "mfa: tambah jasa" on public.services as restrictive for insert to authenticated
  with check ((select private.aal_ok()));
create policy "mfa: ubah jasa" on public.services as restrictive for update to authenticated
  using ((select private.aal_ok())) with check ((select private.aal_ok()));
create policy "mfa: hapus jasa" on public.services as restrictive for delete to authenticated
  using ((select private.aal_ok()));

create policy "mfa: file karya" on storage.objects as restrictive for all to authenticated
  using (bucket_id <> 'deliverables' or (select private.aal_ok()))
  with check (bucket_id <> 'deliverables' or (select private.aal_ok()));

-- ===================== 2) Penarikan atomik =====================
create or replace function public.request_withdrawal_atomic(
  p_artist uuid, p_amount integer, p_bank text, p_number text, p_name text
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_available bigint;
  v_id uuid;
begin
  perform pg_advisory_xact_lock(hashtextextended('withdrawal:' || p_artist::text, 0));
  select coalesce(sum(amount), 0) into v_available
    from public.ledger_entries
    where artist_id = p_artist and status in ('available', 'paid_out');
  if p_amount > v_available then
    raise exception 'saldo_tidak_cukup' using errcode = 'P0001';
  end if;
  insert into public.withdrawals (artist_id, amount, bank_name, account_number, account_name)
    values (p_artist, p_amount, p_bank, p_number, p_name)
    returning id into v_id;
  insert into public.ledger_entries (artist_id, withdrawal_id, type, amount, status)
    values (p_artist, v_id, 'withdrawal', -p_amount, 'available');
  return v_id;
end;
$$;
revoke execute on function public.request_withdrawal_atomic(uuid, integer, text, text, text)
  from public, anon, authenticated;
grant execute on function public.request_withdrawal_atomic(uuid, integer, text, text, text) to service_role;

-- ===================== 3) File karya =====================
alter table public.deliverables add column if not exists preview_path text;

-- Path: {order_id}/{file} = file asli; {order_id}/pratinjau/{file} = pratinjau ber-watermark.
alter policy "pihak terkait unduh karya" on storage.objects
  using (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and (
          o.artist_id = (select auth.uid())
          or (select private.is_admin())
          or (
            o.client_id = (select auth.uid())
            and ((storage.foldername(name))[2] = 'pratinjau' or o.status = 'completed')
          )
        )
    )
  );

update storage.buckets
set allowed_mime_types = array[
  'image/png', 'image/jpeg', 'image/webp', 'image/gif',
  'application/pdf', 'application/zip', 'application/x-zip-compressed',
  'image/vnd.adobe.photoshop', 'application/octet-stream'
]
where id = 'deliverables';

-- ===================== 4) Tolak replay notifikasi =====================
alter table public.payment_events add column if not exists request_id text;
create unique index if not exists payment_events_notification_request_id
  on public.payment_events (request_id)
  where source = 'notification' and signature_valid and request_id is not null;
