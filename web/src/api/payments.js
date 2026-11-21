import { db, unwrap, invoke } from './client.js'

/** { mode: 'mock' | 'sandbox' | 'production', fee_percent } — tidak perlu login. */
export const getAppConfig = () => invoke('config')

export async function getPaymentByInvoice(invoiceNumber) {
  return unwrap(
    await db()
      .from('payments')
      .select('*, order:orders(id, code, service_title)')
      .eq('invoice_number', invoiceNumber)
      .maybeSingle(),
  )
}

/** Hanya mode mock. outcome: 'success' | 'failed'. Kembalikan { status, order_id }. */
export const payMock = (invoiceNumber, outcome = 'success') =>
  invoke('mock_pay', { invoice_number: invoiceNumber, outcome })
