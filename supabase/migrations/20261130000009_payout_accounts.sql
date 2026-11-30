-- Rekening penarikan tersimpan (30 Nov 2026)
-- Satu rekening per artist, ditulis hanya lewat Edge Function setelah verifikasi dua langkah (aal2).
-- name_matches_kyc = nama pemilik rekening cocok dengan nama sesuai KTP hasil verifikasi identitas.

create table public.payout_accounts (
  artist_id uuid primary key references public.profiles (id) on delete cascade,
  bank_code text not null check (bank_code ~ '^[a-z0-9_]{2,20}$'),
  bank_name text not null check (char_length(bank_name) between 2 and 60),
  account_number text not null check (account_number ~ '^\d{5,20}$'),
  account_name text not null check (char_length(account_name) between 3 and 120),
  name_matches_kyc boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger payout_accounts_touch before update on public.payout_accounts
  for each row execute function public.touch_updated_at();

alter table public.payout_accounts enable row level security;

create policy "rekening dibaca pemilik" on public.payout_accounts
  for select to authenticated
  using (artist_id = (select auth.uid()) or (select private.is_admin()));
create policy "mfa: wajib aal2 bila aktif" on public.payout_accounts as restrictive for all to authenticated
  using ((select private.aal_ok())) with check ((select private.aal_ok()));
