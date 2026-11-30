import { useDeferredValue, useEffect, useRef, useState } from 'react'
import { useAnimate } from 'motion/react-mini'
import { Link, useSearchParams } from 'react-router-dom'
import { listActiveServices } from '../api/services.js'
import { useAsync } from '../hooks/useAsync.js'
import { CATEGORIES } from '../lib/constants.js'
import { formatRupiah } from '../lib/format.js'
import { Alert, Button, EmptyState, Input, Loading, PageHeader } from '../components/ui.jsx'
import { ChipButton } from '../components/print.jsx'
import ServiceMedia from '../components/ServiceMedia.jsx'

function ServiceCard({ service }) {
  return (
    <article className="surface interactive-card">
      <Link to={`/jasa/${service.id}`} className="flex h-full flex-col">
        <ServiceMedia service={service} />
        <div className="flex flex-1 flex-col gap-2 p-4 sm:p-5">
          <p className="mono text-muted">
            {service.artist?.display_name}
            {service.artist?.identity_verified_at && <span title="Identitas terverifikasi"> · ✓ terverifikasi</span>}
          </p>
          <h2 className="text-xl leading-tight font-bold">{service.title}</h2>
          <p className="mt-1 text-sm text-body">
            {service.delivery_days} hari · {service.revisions}× revisi
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 border-t border-dashed pt-3">
            <span className="amount">{formatRupiah(service.price)}</span>
            <span className="category-arrow" aria-hidden="true">
              ↗
            </span>
          </div>
        </div>
      </Link>
    </article>
  )
}

export default function Catalog() {
  const { data: services, error } = useAsync(listActiveServices, [])
  const [params, setParams] = useSearchParams()
  const query = params.get('q') ?? ''
  const [draft, setDraft] = useState(null)
  const searchText = draft?.source === query ? draft.value : query
  const deferredText = useDeferredValue(searchText)
  const selected = params.get('kategori')
  const category = CATEGORIES.includes(selected) ? selected : ''
  const q = deferredText.trim().toLocaleLowerCase('id')
  const filtered = services?.filter(
    (service) =>
      (!category || service.category === category) &&
      (!q ||
        service.title.toLocaleLowerCase('id').includes(q) ||
        service.artist?.display_name?.toLocaleLowerCase('id').includes(q)),
  )

  const [results, animate] = useAnimate()
  const previousFilter = useRef(null)
  const searchField = useRef(null)
  const appliedFilter = JSON.stringify([query, category])

  useEffect(() => {
    const changed = previousFilter.current !== null && previousFilter.current !== appliedFilter
    previousFilter.current = appliedFilter
    if (!changed || !results.current || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const animation = animate(
      results.current,
      { transform: ['translateY(4px)', 'translateY(0)'] },
      {
        duration: 0.18,
        ease: 'easeOut',
      },
    )
    return () => animation.stop()
  }, [appliedFilter, animate, results])

  function updateFilters(search, nextCategory, replace = false) {
    const next = new URLSearchParams(params)
    if (search) next.set('q', search)
    else next.delete('q')
    if (nextCategory) next.set('kategori', nextCategory)
    else next.delete('kategori')
    if (next.toString() !== params.toString()) setParams(next, { replace, preventScrollReset: true })
  }

  function resetFilters() {
    setDraft(null)
    updateFilters('', '')
    searchField.current?.focus()
  }

  return (
    <>
      <PageHeader section="Katalog" title="Jelajahi jasa" subtitle="Temukan artist dan gaya yang cocok dengan idemu." />
      <div className="mb-6 grid gap-4">
        <form
          className="grid max-w-md gap-2"
          role="search"
          aria-label="Pencarian katalog"
          onSubmit={(event) => {
            event.preventDefault()
            updateFilters(searchText.trim(), category, true)
          }}
        >
          <label className="mono" htmlFor="catalog-search">
            Cari jasa
          </label>
          <div className="search-row">
            <Input
              prefix="/jasa"
              id="catalog-search"
              ref={searchField}
              autoComplete="off"
              type="search"
              name="q"
              placeholder="Judul jasa atau nama artist…"
              value={searchText}
              onChange={(event) => setDraft({ source: query, value: event.target.value })}
            />
            <Button type="submit" variant="outline">
              Cari
            </Button>
          </div>
        </form>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter kategori">
          {['', ...CATEGORIES].map((option) => (
            <ChipButton
              key={option}
              onClick={() => updateFilters(searchText.trim(), option)}
              aria-pressed={category === option}
            >
              {option || 'Semua'}
            </ChipButton>
          ))}
        </div>
      </div>
      <div ref={results}>
        {error ? (
          <Alert>{error.message}</Alert>
        ) : !filtered ? (
          <Loading />
        ) : (
          <>
            <p role="status" className="mono mb-3 text-muted">
              {filtered.length} jasa
            </p>
            {filtered.length === 0 ? (
              <EmptyState
                title={q || category ? 'Belum ada jasa yang cocok' : 'Belum ada jasa aktif'}
                body={q || category ? 'Coba kata pencarian atau kategori lain.' : undefined}
                action={
                  (q || category) && (
                    <Button variant="outline" onClick={resetFilters}>
                      Hapus filter
                    </Button>
                  )
                }
              />
            ) : (
              <div className="catalog-grid grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((service) => (
                  <ServiceCard key={service.id} service={service} />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </>
  )
}
