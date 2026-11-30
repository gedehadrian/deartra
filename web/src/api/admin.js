// Khusus akun ber-role admin (RLS mengizinkan admin membaca semua baris).
import { db, unwrap, invoke } from './client.js'

export async function listAllOrders(limit = 100) {
  return unwrap(
    await db()
      .from('orders')
      .select(
        'id, code, service_title, amount, platform_fee, status, created_at, payments(status, mode, channel, invoice_number, created_at)',
      )
      .order('created_at', { ascending: false })
      .order('created_at', { referencedTable: 'payments', ascending: false })
      .limit(limit),
  )
}

export async function listAllWithdrawals(limit = 100) {
  return unwrap(
    await db()
      .from('withdrawals')
      .select('*, artist:profiles(display_name, identity_verified_at, artist_verifications(verified_name, status))')
      .order('created_at', { ascending: false })
      .limit(limit),
  )
}

export async function listPaymentEvents(limit = 50) {
  return unwrap(await db().from('payment_events').select('*').order('created_at', { ascending: false }).limit(limit))
}

/** decision: 'paid' | 'rejected' */
export const processWithdrawal = (withdrawalId, decision, note = '') =>
  invoke('process_withdrawal', { withdrawal_id: withdrawalId, decision, note })
