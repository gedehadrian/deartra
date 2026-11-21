import { Link } from 'react-router-dom'
import { listMyOrders } from '../api/orders.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAsync } from '../hooks/useAsync.js'
import { ORDER_STATUS } from '../lib/constants.js'
import { formatDate, formatRupiah } from '../lib/format.js'
import { Alert, EmptyState, LinkButton, Loading, PageHeader, StatusBadge } from '../components/ui.jsx'
import { OrderTrack } from '../components/print.jsx'

export default function Orders() {
  const { user, profile } = useAuth()
  const isArtist = profile?.role === 'artist'
  const { data: orders, error } = useAsync(listMyOrders, [user?.id])
  const browse = !isArtist && (
    <LinkButton to="/jasa" variant="outline">
      Pesan jasa baru
    </LinkButton>
  )

  return (
    <>
      <PageHeader
        section={isArtist ? 'Artist' : undefined}
        title="Pesanan"
        subtitle={
          isArtist ? 'Pesanan dari klien dan pesanan yang kamu buat.' : 'Pantau pesanan dan lihat tahap pengerjaannya.'
        }
        action={browse}
      />
      {error ? (
        <Alert>{error.message}</Alert>
      ) : !orders ? (
        <Loading />
      ) : orders.length === 0 ? (
        <EmptyState
          title="Belum ada pesanan"
          body={isArtist ? 'Pesanan dari klien akan muncul di sini.' : 'Pilih artist dan mulai komisi pertamamu.'}
        />
      ) : (
        <ul className="grid gap-3">
          {orders.map((order) => {
            const incoming = order.artist_id === user.id
            return (
              <li key={order.id}>
                <Link
                  to={`/pesanan/${order.id}`}
                  className="surface order-row grid gap-4 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,15rem)] sm:items-center sm:p-5"
                >
                  <div className="min-w-0">
                    <p className="mono text-muted">
                      {order.code} ·{' '}
                      {incoming ? `dari ${order.client?.display_name}` : `ke ${order.artist?.display_name}`}
                    </p>
                    <h2 className="order-title mt-1 text-xl font-bold">{order.service_title}</h2>
                    <p className="mt-1 text-sm text-muted">{formatDate(order.created_at)}</p>
                  </div>
                  <div className="grid gap-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <StatusBadge map={ORDER_STATUS} value={order.status} />
                      <span className="amount">{formatRupiah(incoming ? order.artist_amount : order.amount)}</span>
                    </div>
                    <OrderTrack status={order.status} />
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
