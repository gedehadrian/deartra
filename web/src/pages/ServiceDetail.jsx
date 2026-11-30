import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getService, serviceImageUrl } from '../api/services.js'
import { getAppConfig } from '../api/payments.js'
import { goToCheckout, placeOrder } from '../api/orders.js'
import { useAuth } from '../hooks/useAuth.jsx'
import { useAction, useAsync } from '../hooks/useAsync.js'
import { formatRupiah } from '../lib/format.js'
import { Alert, Button, Card, Field, LinkButton, Loading, PageHeader, Textarea } from '../components/ui.jsx'
import { Receipt } from '../components/print.jsx'
import ServiceMedia from '../components/ServiceMedia.jsx'

export default function ServiceDetail() {
  const { id } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: service, error: loadError } = useAsync(() => getService(id), [id])
  const { data: config } = useAsync(() => getAppConfig().catch(() => null), [])
  const [brief, setBrief] = useState('')
  const [agree, setAgree] = useState(false)
  const [shown, setShown] = useState(0)
  const [act, busy, error] = useAction()

  if (service === undefined && !loadError) return <Loading />
  if (loadError || !service) return <Alert>{loadError?.message ?? 'Jasa tidak ditemukan.'}</Alert>

  const isOwn = user?.id === service.artist_id
  const verified = Boolean(service.artist?.identity_verified_at)
  const images = service.image_paths ?? []
  const price = formatRupiah(service.price)
  const order = (event) => {
    event.preventDefault()
    if (busy) return
    act('order', async () => {
      const result = await placeOrder({ serviceId: service.id, brief })
      goToCheckout(result.checkout_url, result.mode, navigate)
    })
  }

  return (
    <>
      <Link to="/jasa" className="mono inline-flex min-h-11 items-center hover:underline">
        ← Semua jasa
      </Link>
      <PageHeader
        title={service.title}
        subtitle={`oleh ${service.artist?.display_name ?? 'artist DeArtra'}${verified ? ' · identitas terverifikasi' : ''}`}
        section={service.category}
      />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid min-w-0 content-start gap-4">
          <div className="surface">
            <ServiceMedia service={service} imagePath={images[shown] ?? images[0]} className="border-b-0" />
          </div>
          {images.length > 1 && (
            <ul className="grid grid-cols-3 gap-3" aria-label="Gambar contoh lainnya">
              {images.map((path, i) => (
                <li key={path}>
                  <button
                    type="button"
                    aria-label={`Lihat gambar contoh ${i + 1}`}
                    aria-pressed={i === shown}
                    onClick={() => setShown(i)}
                    className={`block w-full border ${i === shown ? 'outline outline-2 outline-ink' : ''}`}
                  >
                    <img src={serviceImageUrl(path)} alt="" className="aspect-[16/10] w-full object-cover" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Card>
            <h2 className="mb-3 text-xl font-bold">Deskripsi jasa</h2>
            <p className="whitespace-pre-line text-body">{service.description}</p>
          </Card>
          {service.artist?.bio && (
            <Card>
              <h2 className="mb-2 text-xl font-bold">Tentang artist</h2>
              <p className="whitespace-pre-line text-body">{service.artist.bio}</p>
            </Card>
          )}
        </div>

        <Card className="h-fit lg:sticky lg:top-24">
          <Receipt
            rows={[
              ['Pengerjaan setelah dibayar', `${service.delivery_days} hari`],
              ['Jatah revisi', `${service.revisions}×`],
            ]}
            total={['Total jasa', price]}
          />
          <p className="my-4 text-sm text-body">Dana ditahan sampai kamu menyetujui karya.</p>
          {!user ? (
            <LinkButton to={`/masuk?next=/jasa/${service.id}`} className="w-full">
              Masuk untuk memesan
            </LinkButton>
          ) : isOwn ? (
            <Alert tone="amber">Ini jasa milikmu.</Alert>
          ) : !service.is_active ? (
            <Alert tone="amber">Jasa ini sedang tidak menerima pesanan.</Alert>
          ) : config?.kyc_required && !verified ? (
            <Alert tone="amber">
              Artist ini belum menyelesaikan verifikasi identitas, jadi jasanya belum bisa dipesan.
            </Alert>
          ) : (
            <form onSubmit={order} autoComplete="off" className="flex flex-col gap-4">
              {error && <Alert>{error}</Alert>}
              <Field
                label="Brief untuk artist"
                hint="Ceritakan ide, gaya, ukuran, dan referensi. Minimal 10 karakter."
                htmlFor="brief"
              >
                <Textarea
                  id="brief"
                  name="brief"
                  required
                  minLength={10}
                  maxLength={3000}
                  value={brief}
                  onChange={(event) => setBrief(event.target.value)}
                />
              </Field>
              <label className="flex items-start gap-2 text-sm text-body">
                <input
                  type="checkbox"
                  name="agree"
                  className="mt-1 size-4 shrink-0"
                  checked={agree}
                  onChange={(event) => setAgree(event.target.checked)}
                  required
                />
                Saya paham DeArtra tidak menerima konten dewasa, dan dana baru diteruskan setelah saya menyetujui karya.
              </label>
              <Button type="submit" loading={busy === 'order'} disabled={!agree} className="w-full">
                Pesan &amp; bayar {price}
              </Button>
            </form>
          )}
          <Link
            to={`/bantuan?kategori=konten&jasa=${service.id}`}
            className="mt-4 inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4"
          >
            Laporkan jasa
          </Link>
        </Card>
      </div>
    </>
  )
}
