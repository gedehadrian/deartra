import { Card, LinkButton } from '../components/ui.jsx'
import { Halftone } from '../components/print.jsx'

export default function NotFound() {
  return (
    <Card className="empty-state">
      <Halftone className="print-error-code">404</Halftone>
      <h1 className="text-3xl font-bold">Halaman tidak ditemukan</h1>
      <p className="max-w-md text-body">Periksa alamat halaman atau kembali ke katalog jasa.</p>
      <LinkButton to="/jasa">Jelajahi jasa</LinkButton>
    </Card>
  )
}
