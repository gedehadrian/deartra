// Saldo & penarikan artist.
import { db, unwrap, invoke } from './client.js'

/** { pending, available, paid_out } dalam rupiah. */
export async function getBalance(artistId) {
  const row = unwrap(await db().from('artist_balances').select('*').eq('artist_id', artistId).maybeSingle())
  return row ?? { pending: 0, available: 0, paid_out: 0 }
}

export async function listWithdrawals(artistId) {
  return unwrap(
    await db().from('withdrawals').select('*').eq('artist_id', artistId).order('created_at', { ascending: false }),
  )
}

export const requestWithdrawal = ({ amount, bankName, accountNumber, accountName }) =>
  invoke('request_withdrawal', {
    amount: Number(amount),
    bank_name: bankName,
    account_number: accountNumber,
    account_name: accountName,
  })
