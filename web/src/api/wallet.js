// Saldo, rekening tersimpan, dan penarikan artist.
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

/** Rekening tujuan penarikan yang tersimpan, atau null. */
export async function getPayoutAccount(artistId) {
  return unwrap(await db().from('payout_accounts').select('*').eq('artist_id', artistId).maybeSingle())
}

/** Simpan/ganti rekening (server mewajibkan verifikasi dua langkah). */
export const savePayoutAccount = ({ bankCode, accountNumber, accountName }) =>
  invoke('save_payout_account', { bank_code: bankCode, account_number: accountNumber, account_name: accountName })

/** Dana selalu dikirim ke rekening tersimpan. */
export const requestWithdrawal = ({ amount }) => invoke('request_withdrawal', { amount: Number(amount) })
