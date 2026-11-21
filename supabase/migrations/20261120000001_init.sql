-- DeArtra: skema awal marketplace art commission
-- Semua penulisan data uang (orders, payments, ledger, withdrawals) hanya lewat
-- Edge Functions (service role). Browser hanya boleh membaca data miliknya sendiri.

create extension if not exists pgcrypto;

-- ===================== Tipe =====================
create type public.user_role as enum ('client', 'artist', 'admin');
create type public.order_status as enum (
  'awaiting_payment', 'in_progress', 'delivered', 'revision_requested',
  'completed', 'cancelled', 'refunded'
);
create type public.payment_status as enum (
  'pending', 'paid_held', 'released', 'failed', 'expired', 'refunded'
);
create type public.ledger_status as enum ('pending', 'available', 'paid_out', 'reversed');
create type public.withdrawal_status as enum ('requested', 'paid', 'rejected');

-- ===================== Tabel =====================
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  role public.user_role not null default 'client',
  display_name text not null check (char_length(display_name) between 2 and 60),
  bio text check (char_length(bio) <= 500),
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(title) between 3 and 80),
  description text not null check (char_length(description) between 10 and 2000),
  category text not null,
  price integer not null check (price between 10000 and 100000000),
  delivery_days integer not null check (delivery_days between 1 and 60),
  revisions integer not null default 2 check (revisions between 0 and 10),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index services_artist_idx on public.services (artist_id);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  client_id uuid not null references public.profiles (id),
  artist_id uuid not null references public.profiles (id),
  service_id uuid not null references public.services (id),
  service_title text not null,
  brief text not null check (char_length(brief) between 10 and 3000),
  amount integer not null check (amount > 0),
  platform_fee integer not null check (platform_fee >= 0),
  artist_amount integer not null check (artist_amount >= 0),
  revisions_allowed integer not null default 2,
  revisions_used integer not null default 0,
  status public.order_status not null default 'awaiting_payment',
  delivery_days integer not null,
  due_at timestamptz,
  delivered_at timestamptz,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (client_id <> artist_id),
  check (platform_fee + artist_amount = amount)
);
create index orders_client_idx on public.orders (client_id);
create index orders_artist_idx on public.orders (artist_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  invoice_number text not null unique,
  mode text not null check (mode in ('mock', 'sandbox', 'production')),
  amount integer not null,
  status public.payment_status not null default 'pending',
  checkout_url text,
  request_id text,               -- Request-Id saat membuat checkout
  original_request_id text,      -- transaction.original_request_id dari DOKU (dipakai saat release)
  channel text,
  expires_at timestamptz,
  paid_at timestamptz,
  released_at timestamptz,
  settlement_date date,
  settlement_amount integer,
  created_at timestamptz not null default now()
);
create index payments_order_idx on public.payments (order_id);

create table public.payment_events (
  id bigint generated always as identity primary key,
  invoice_number text,
  source text not null,           -- notification | check_status | mock | release
  signature_valid boolean,
  headers jsonb,
  body jsonb,
  created_at timestamptz not null default now()
);

create table public.deliverables (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  artist_id uuid not null references public.profiles (id),
  file_path text not null,
  note text,
  created_at timestamptz not null default now()
);
create index deliverables_order_idx on public.deliverables (order_id);

create table public.order_events (
  id bigint generated always as identity primary key,
  order_id uuid not null references public.orders (id) on delete cascade,
  actor_id uuid references public.profiles (id),
  type text not null,
  note text,
  created_at timestamptz not null default now()
);
create index order_events_order_idx on public.order_events (order_id);

create table public.ledger_entries (
  id bigint generated always as identity primary key,
  artist_id uuid not null references public.profiles (id),
  order_id uuid references public.orders (id),
  withdrawal_id uuid,
  type text not null check (type in ('order_earning', 'withdrawal')),
  amount integer not null,        -- positif = masuk, negatif = keluar
  status public.ledger_status not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index ledger_artist_idx on public.ledger_entries (artist_id);
create unique index ledger_one_earning_per_order on public.ledger_entries (order_id)
  where type = 'order_earning';

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references public.profiles (id),
  amount integer not null check (amount >= 10000),
  bank_name text not null,
  account_number text not null,
  account_name text not null,
  status public.withdrawal_status not null default 'requested',
  admin_note text,
  created_at timestamptz not null default now(),
  processed_at timestamptz
);
create index withdrawals_artist_idx on public.withdrawals (artist_id);

-- ===================== Fungsi bantu =====================
create or replace function public.is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

-- Saldo artist: pending (dana masih ditahan), available (bisa ditarik).
-- (Definisi final ada di migrasi 20261120000003_fix_artist_balances.sql)
create or replace view public.artist_balances
with (security_invoker = true) as
select
  p.id as artist_id,
  coalesce(sum(l.amount) filter (where l.status = 'pending'), 0)::integer as pending,
  coalesce(sum(l.amount) filter (where l.status = 'available'), 0)::integer as available,
  coalesce(-sum(l.amount) filter (where l.status = 'paid_out'), 0)::integer as paid_out
from public.profiles p
left join public.ledger_entries l on l.artist_id = p.id
where p.role = 'artist'
group by p.id;

-- Profil otomatis saat user mendaftar. Role hanya boleh client/artist.
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
declare
  wanted text := coalesce(new.raw_user_meta_data ->> 'role', 'client');
begin
  insert into public.profiles (id, role, display_name)
  values (
    new.id,
    case when wanted = 'artist' then 'artist'::public.user_role else 'client'::public.user_role end,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(new.email, '@', 1))
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- User tidak boleh mengubah role-nya sendiri.
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
as $$
begin
  if new.role is distinct from old.role and current_user not in ('postgres', 'service_role', 'supabase_admin') then
    raise exception 'role tidak bisa diubah';
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger orders_touch before update on public.orders
  for each row execute function public.touch_updated_at();
create trigger ledger_touch before update on public.ledger_entries
  for each row execute function public.touch_updated_at();

-- ===================== RLS =====================
alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.orders enable row level security;
alter table public.payments enable row level security;
alter table public.payment_events enable row level security;
alter table public.deliverables enable row level security;
alter table public.order_events enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.withdrawals enable row level security;

-- profiles: publik bisa melihat nama artist; user mengubah profilnya sendiri.
create policy "profiles dibaca semua" on public.profiles
  for select using (true);
create policy "profil sendiri diubah" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- services: jasa aktif publik; artist mengelola jasanya sendiri.
create policy "jasa aktif dibaca semua" on public.services
  for select using (is_active or artist_id = (select auth.uid()) or (select public.is_admin()));
create policy "artist tambah jasa" on public.services
  for insert to authenticated
  with check (
    artist_id = (select auth.uid())
    and exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'artist')
  );
create policy "artist ubah jasa" on public.services
  for update to authenticated
  using (artist_id = (select auth.uid())) with check (artist_id = (select auth.uid()));
create policy "artist hapus jasa" on public.services
  for delete to authenticated using (artist_id = (select auth.uid()));

-- orders, payments, deliverables, events: hanya pihak terkait + admin, read-only.
create policy "order dibaca pihak terkait" on public.orders
  for select to authenticated
  using (client_id = (select auth.uid()) or artist_id = (select auth.uid()) or (select public.is_admin()));

create policy "payment dibaca pihak terkait" on public.payments
  for select to authenticated
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()))
  ) or (select public.is_admin()));

create policy "event pembayaran hanya admin" on public.payment_events
  for select to authenticated using ((select public.is_admin()));

create policy "karya dibaca pihak terkait" on public.deliverables
  for select to authenticated
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()))
  ) or (select public.is_admin()));

create policy "riwayat order dibaca pihak terkait" on public.order_events
  for select to authenticated
  using (exists (
    select 1 from public.orders o where o.id = order_id
      and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()))
  ) or (select public.is_admin()));

create policy "ledger dibaca pemilik" on public.ledger_entries
  for select to authenticated
  using (artist_id = (select auth.uid()) or (select public.is_admin()));

create policy "penarikan dibaca pemilik" on public.withdrawals
  for select to authenticated
  using (artist_id = (select auth.uid()) or (select public.is_admin()));

-- ===================== Storage: file karya =====================
insert into storage.buckets (id, name, public, file_size_limit)
values ('deliverables', 'deliverables', false, 26214400)
on conflict (id) do nothing;

-- Path file: {order_id}/{nama-file}
create policy "artist unggah karya order-nya" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and o.artist_id = (select auth.uid())
        and o.status in ('in_progress', 'revision_requested')
    )
  );

create policy "pihak terkait unduh karya" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'deliverables'
    and exists (
      select 1 from public.orders o
      where o.id::text = (storage.foldername(name))[1]
        and (o.client_id = (select auth.uid()) or o.artist_id = (select auth.uid()) or (select public.is_admin()))
    )
  );
