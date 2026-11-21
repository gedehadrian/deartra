-- Penarikan yang sudah dibayar tetap mengurangi saldo "bisa ditarik".
create or replace view public.artist_balances
with (security_invoker = true) as
select
  p.id as artist_id,
  coalesce(sum(l.amount) filter (where l.status = 'pending'), 0)::integer as pending,
  coalesce(sum(l.amount) filter (where l.status in ('available', 'paid_out')), 0)::integer as available,
  coalesce(-sum(l.amount) filter (where l.status = 'paid_out'), 0)::integer as paid_out
from public.profiles p
left join public.ledger_entries l on l.artist_id = p.id
where p.role = 'artist'
group by p.id;
