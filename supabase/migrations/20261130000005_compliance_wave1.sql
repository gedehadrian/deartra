-- Kepatuhan gelombang 1 (30 Nov 2026)
-- 1) is_admin() dipindah ke skema "private" supaya tidak bisa dipanggil lewat /rest/v1/rpc
--    (temuan Supabase Security Advisor 0028/0029). Kebijakan RLS memakai versi privat.
-- 2) user_consents: bukti persetujuan S&K, Kebijakan Privasi, dan usia minimal 18 tahun
--    (UU 27/2022 Pasal 20 dan Pasal 25). Pendaftaran tanpa persetujuan ditolak di database.
-- 3) complaints: kanal pengaduan dan laporan konten (PP 80/2019; Permenkominfo 5/2020 Pasal 10).

-- ===================== 1) is_admin privat =====================
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

create or replace function private.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;
revoke execute on function private.is_admin() from public;
grant execute on function private.is_admin() to anon, authenticated, service_role;

alter policy "jasa aktif dibaca semua" on public.services
  using (is_active or artist_id = (select auth.uid()) or (select private.is_admin()));

alter policy "order dibaca pihak terkait" on public.orders
  using (client_id = (select auth.uid()) or artist_id = (select auth.uid()) or (select private.is_admin()));

alter policy "payment dibaca pihak terkait" on public.payments
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()))
  ) or (select private.is_admin()));

alter policy "event pembayaran hanya admin" on public.payment_events
  using ((select private.is_admin()));

alter policy "karya dibaca pihak terkait" on public.deliverables
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()))
  ) or (select private.is_admin()));

alter policy "riwayat order dibaca pihak terkait" on public.order_events
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()))
  ) or (select private.is_admin()));

alter policy "ledger dibaca pemilik" on public.ledger_entries
  using (artist_id = (select auth.uid()) or (select private.is_admin()));

alter policy "penarikan dibaca pemilik" on public.withdrawals
  using (artist_id = (select auth.uid()) or (select private.is_admin()));

alter policy "pihak terkait unduh karya" on storage.objects
  using (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()) or (select private.is_admin()))
    )
  );

-- Versi lama tidak dipakai kebijakan mana pun lagi; tutup aksesnya dari API.
revoke execute on function public.is_admin() from public, anon, authenticated;

-- ===================== 2) Persetujuan =====================
create table public.user_consents (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  document text not null check (document in ('terms', 'privacy', 'age_18')),
  version text not null check (char_length(version) between 1 and 20),
  accepted_at timestamptz not null default now(),
  unique (user_id, document, version)
);
create index user_consents_user_idx on public.user_consents (user_id);
alter table public.user_consents enable row level security;

create policy "persetujuan dibaca pemilik" on public.user_consents
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "persetujuan dicatat pemilik" on public.user_consents
  for insert to authenticated
  with check (user_id = (select auth.uid()));

-- Profil + bukti persetujuan dibuat saat user mendaftar.
-- Metadata pendaftaran wajib berisi terms_version, privacy_version, dan age_confirmed = true.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  wanted text := coalesce(meta ->> 'role', 'client');
  terms_v text := nullif(trim(meta ->> 'terms_version'), '');
  privacy_v text := nullif(trim(meta ->> 'privacy_version'), '');
begin
  if terms_v is null or privacy_v is null or coalesce(meta ->> 'age_confirmed', '') <> 'true' then
    raise exception 'Pendaftaran wajib menyetujui Syarat & Ketentuan, Kebijakan Privasi, dan menyatakan usia minimal 18 tahun.'
      using errcode = 'check_violation';
  end if;

  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    case when wanted = 'artist' then 'artist'::public.user_role else 'client'::public.user_role end,
    coalesce(nullif(trim(meta ->> 'display_name'), ''), split_part(new.email, '@', 1))
  );

  insert into public.user_consents (user_id, document, version) values
    (new.id, 'terms', left(terms_v, 20)),
    (new.id, 'privacy', left(privacy_v, 20)),
    (new.id, 'age_18', left(terms_v, 20));
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

-- ===================== 3) Pengaduan dan laporan konten =====================
create table public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  category text not null check (category in ('transaksi', 'konten', 'data_pribadi', 'keamanan', 'lainnya')),
  order_code text check (char_length(order_code) <= 40),
  service_id uuid references public.services (id) on delete set null,
  subject text not null check (char_length(subject) between 5 and 120),
  message text not null check (char_length(message) between 20 and 3000),
  status text not null default 'baru' check (status in ('baru', 'diproses', 'selesai')),
  admin_note text check (char_length(admin_note) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index complaints_user_idx on public.complaints (user_id);
create index complaints_status_idx on public.complaints (status, created_at desc);

create trigger complaints_touch before update on public.complaints
  for each row execute function public.touch_updated_at();

alter table public.complaints enable row level security;

create policy "pengaduan dibaca pemilik" on public.complaints
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));
create policy "pengaduan dibuat pemilik" on public.complaints
  for insert to authenticated
  with check (user_id = (select auth.uid()) and status = 'baru' and admin_note is null);
create policy "pengaduan diubah admin" on public.complaints
  for update to authenticated
  using ((select private.is_admin())) with check ((select private.is_admin()));
