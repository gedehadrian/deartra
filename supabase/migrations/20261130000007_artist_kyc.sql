-- Verifikasi identitas artist (KYC) lewat Didit (30 Nov 2026)
-- PP 80/2019: para pihak dalam perdagangan elektronik wajib punya identitas yang jelas.
-- Minimisasi data (UU 27/2022): foto KTP dan selfie tetap di Didit. DeArtra hanya menyimpan status,
-- id sesi, dan nama sesuai dokumen (untuk mencocokkan nama pemilik rekening saat penarikan).

create table public.artist_verifications (
  artist_id uuid primary key references public.profiles (id) on delete cascade,
  provider text not null default 'didit',
  status text not null default 'not_started'
    check (status in ('not_started', 'in_progress', 'in_review', 'approved', 'declined', 'expired')),
  session_id text,
  verified_name text check (char_length(verified_name) <= 120),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger artist_verifications_touch before update on public.artist_verifications
  for each row execute function public.touch_updated_at();

alter table public.artist_verifications enable row level security;

-- Hanya dibaca pemilik dan admin; semua penulisan lewat Edge Function (service role).
create policy "verifikasi dibaca pemilik" on public.artist_verifications
  for select to authenticated
  using (artist_id = (select auth.uid()) or (select private.is_admin()));
create policy "mfa: wajib aal2 bila aktif" on public.artist_verifications as restrictive for all to authenticated
  using ((select private.aal_ok())) with check ((select private.aal_ok()));

-- Lencana publik "identitas terverifikasi" di katalog. Tidak bisa diubah pengguna sendiri.
alter table public.profiles add column if not exists identity_verified_at timestamptz;

create or replace function public.prevent_role_change()
returns trigger
language plpgsql set search_path = public
as $$
begin
  if (new.role is distinct from old.role or new.identity_verified_at is distinct from old.identity_verified_at)
     and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'role dan status verifikasi tidak bisa diubah sendiri';
  end if;
  return new;
end;
$$;
