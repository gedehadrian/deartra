import { useNavigate, useParams } from 'react-router-dom'
import { getPaymentByInvoice, payMock } from '../api/payments.js'
import { useAction, useAsync } from '../hooks/useAsync.js'
import { formatRupiah } from '../lib/format.js'
import { Alert, Button, Card, Loading, PageHeader } from '../components/ui.jsx'
import { Receipt } from '../components/print.jsx'

// Pengganti halaman DOKU Checkout saat PAYMENT_MODE=mock.
export default function MockPay() {
  const { invoice } = useParams()
  const navigate = useNavigate()
  const { data: payment, error: loadError } = useAsync(() => getPaymentByInvoice(invoice), [invoice])
  const [act, busy, error] = useAction()

  const pay = (outcome) => {
    if (busy) return
    act(outcome, async () => {
      const res = await payMock(invoice, outcome)
      navigate(`/pesanan/${res.order_id}`, { replace: true })
    })
  }

  if (payment === undefined && !loadError) return <Loading />
  if (!payment) return <Alert>{loadError?.message ?? 'Tagihan tidak ditemukan.'}</Alert>

  return (
    <div className="auth-shell">
      <PageHeader section="Simulasi DOKU" title="Pembayaran simulasi" subtitle={payment.order?.service_title} />
      <Card>
        <Receipt
          title="Rincian tagihan"
          rows={[['Nomor tagihan', payment.invoice_number]]}
          total={['Total tagihan', formatRupiah(payment.amount)]}
        />
        <div className="mt-4">
          <Alert tone="amber">Ini pengganti halaman DOKU selama mode simulasi. Tidak ada uang yang berpindah.</Alert>
        </div>
        {error && (
          <div className="mt-3">
            <Alert>{error}</Alert>
          </div>
        )}
        {payment.status !== 'pending' ? (
          <p className="mt-6 text-body">Tagihan ini sudah tidak menunggu pembayaran.</p>
        ) : (
          <div className="mt-6 flex flex-col gap-3">
            <Button onClick={() => pay('success')} loading={busy === 'success'} disabled={!!busy}>
              Bayar sekarang (simulasi)
            </Button>
            <Button variant="outline" onClick={() => pay('failed')} loading={busy === 'failed'} disabled={!!busy}>
              Simulasikan pembayaran gagal
            </Button>
          </div>
        )}
      </Card>
    </div>
  )
}
