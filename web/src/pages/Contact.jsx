// Halaman Hubungi Kami: kontak resmi, jalur pengaduan, waktu tanggapan, dan identitas pengelola.
import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { COMPANY, CONTACT } from '../lib/constants.js'
import { Card, LinkButton, PageHeader } from '../components/ui.jsx'

const EMAILS = [
  { email: CONTACT.support, for: 'Pertanyaan umum, pesanan, pembayaran, dan pengembalian dana' },
  { email: CONTACT.privacy, for: 'Data pribadi: akses, perbaikan, atau penghapusan akun' },
  { email: CONTACT.security, for: 'Laporan celah keamanan' },
]

export default function Contact() {
  useEffect(() => {
    const previous = document.title
    document.title = 'Hubungi Kami · DeArtra'
    return () => {
      document.title = previous
    }
  }, [])

  return (
    <>
      <PageHeader
        title="Hubungi Kami"
        subtitle="Ada pertanyaan soal pesanan, pembayaran, atau akunmu? Hubungi kami lewat salah satu jalur di bawah."
        section="Kontak"
      />
      <div className="grid max-w-2xl gap-6">
        <Card>
          <h2 className="mb-3 text-xl font-bold">Email dan WhatsApp</h2>
          <ul className="grid gap-3 text-body">
            {EMAILS.map((item) => (
              <li key={item.email}>
                <a className="font-semibold underline underline-offset-4" href={`mailto:${item.email}`}>
                  {item.email}
                </a>
                <br />
                <span className="text-sm">{item.for}</span>
              </li>
            ))}
            {CONTACT.phone && (
              <li>
                <a
                  className="font-semibold underline underline-offset-4"
                  href={CONTACT.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  WhatsApp {CONTACT.phone}
                </a>
                <br />
                <span className="text-sm">
                  Chat bisnis untuk pertanyaan cepat. Pengaduan resmi tetap lewat halaman Bantuan.
                </span>
              </li>
            )}
          </ul>
        </Card>

        <Card>
          <h2 className="mb-3 text-xl font-bold">Formulir pengaduan</h2>
          <p className="text-body">
            Untuk masalah pesanan, pembatalan, sengketa, atau laporan jasa yang melanggar, kirim pengaduan lewat halaman
            Bantuan. Sertakan kode pesanan bila ada. Setelah masuk, status pengaduanmu bisa dipantau di halaman yang
            sama.
          </p>
          <LinkButton to="/bantuan" className="mt-4">
            Buka halaman Bantuan
          </LinkButton>
        </Card>

        <Card>
          <h2 className="mb-3 text-xl font-bold">Waktu tanggapan</h2>
          <ul className="grid list-disc gap-2 pl-5 text-body">
            <li>Pengaduan ditanggapi paling lambat 1 × 24 jam.</li>
            <li>
              Konten terlarang diturunkan paling lambat 1 × 24 jam, atau 4 jam untuk konten mendesak (
              <Link className="underline underline-offset-4" to="/syarat#laporan">
                Syarat &amp; Ketentuan poin 8
              </Link>
              ).
            </li>
            <li>
              Pengembalian dana diproses paling lambat 14 hari kerja setelah disetujui (
              <Link className="underline underline-offset-4" to="/pengembalian-dana">
                Kebijakan Pengembalian Dana
              </Link>
              ).
            </li>
          </ul>
        </Card>

        <Card>
          <h2 className="mb-3 text-xl font-bold">Pengelola</h2>
          <ul className="grid gap-1 text-body">
            <li className="font-semibold">{COMPANY.name}</li>
            <li>NIB {COMPANY.nib}</li>
            <li>Terdaftar sebagai Penyelenggara Sistem Elektronik Lingkup Privat No. {COMPANY.pse}</li>
            {CONTACT.address && <li>{CONTACT.address}</li>}
            <li>Situs: deartra.id</li>
          </ul>
          <p className="mt-3 text-sm text-body">
            Pembayaran diproses oleh DOKU (PT Nusa Satu Inti Artha), penyedia jasa pembayaran berizin Bank Indonesia.
          </p>
        </Card>
      </div>
    </>
  )
}
