import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button, Input } from '../ui.jsx'
import { Halftone, HeadlineWords } from '../print.jsx'
import CommissionPreview from './CommissionPreview.jsx'

const tickerMessages = [
  'Dana ditahan sampai kamu setuju',
  'Virtual Account · QRIS segera hadir',
  'Karya dari artist Indonesia',
]

function Ticker() {
  const [paused, setPaused] = useState(false)

  return (
    <div className="ticker" data-paused={paused}>
      <ul className="ticker-static mono">
        {tickerMessages.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
      <div className="ticker-viewport" aria-hidden="true">
        <div className="ticker-track">
          {[0, 1].map((copy) => (
            <div className="ticker-group" key={copy}>
              {[...tickerMessages, ...tickerMessages].map((message, index) => (
                <span className="mono ticker-item" key={index}>
                  <Halftone>✦</Halftone>
                  {message}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
      <button
        type="button"
        className="ticker-toggle font-mono"
        aria-label={paused ? 'Jalankan teks berjalan' : 'Jeda teks berjalan'}
        onClick={() => setPaused(!paused)}
      >
        <span aria-hidden="true">{paused ? '▶' : 'Ⅱ'}</span>
      </button>
    </div>
  )
}

export default function Hero() {
  const navigate = useNavigate()

  function search(event) {
    event.preventDefault()
    const query = new FormData(event.currentTarget).get('q').trim()
    navigate(query ? `/jasa?${new URLSearchParams({ q: query })}` : '/jasa')
  }

  return (
    <div className="hero-shell">
      <section className="shell hero" aria-labelledby="judul-beranda">
        <div className="hero-copy">
          <p className="hero-kicker mono">Komisi seni digital Indonesia</p>
          <h1 id="judul-beranda" className="hero-title">
            <span className="hero-title-line">
              <HeadlineWords text="Dari idemu," />
            </span>{' '}
            <span className="hero-title-line">
              <HeadlineWords text="lahir karya." delay={84} />
            </span>
          </h1>
          <p className="hero-intro">
            Temukan artist untuk mengerjakan idemu. Ceritakan brief-nya, lalu bayar di DeArtra. Dana diteruskan setelah
            kamu menyetujui hasilnya.
          </p>
          <form className="hero-search" onSubmit={search} role="search" aria-label="Pencarian katalog">
            <label className="mono" htmlFor="hero-search">
              Cari berdasarkan jasa atau nama artist
            </label>
            <div className="search-row">
              <Input prefix="/jasa" id="hero-search" name="q" type="search" placeholder="Misal: ilustrasi latar…" />
              <Button type="submit">Cari jasa</Button>
            </div>
          </form>
          <Link className="hero-browse" to="/jasa">
            Lihat semua jasa <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <CommissionPreview />
      </section>
      <div className="shell">
        <Ticker />
      </div>
    </div>
  )
}
