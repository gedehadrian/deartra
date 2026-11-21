import { useEffect, useId, useRef } from 'react'

function ChipContents({ children }) {
  return (
    <>
      <span className="chip-mark" aria-hidden="true">
        /
      </span>
      <span className="chip-label">{children}</span>
    </>
  )
}

export function Chip({ children, className = '' }) {
  return (
    <span className={`path-chip ${className}`}>
      <ChipContents>{children}</ChipContents>
    </span>
  )
}

export function ChipButton({ children, className = '', ...props }) {
  return (
    <button type="button" {...props} className={`path-chip path-chip--control ${className}`}>
      <ChipContents>{children}</ChipContents>
    </button>
  )
}

export function Eyebrow({ children, note }) {
  return (
    <div className="eyebrow">
      <span>{children}</span>
      {note && <span>{note}</span>}
    </div>
  )
}

export function Halftone({ children, className = '' }) {
  return (
    <span className={`halftone-type ${className}`} aria-hidden="true">
      {children}
    </span>
  )
}

export function HalftoneMark({ className = '' }) {
  const pattern = useId()
  return (
    <svg viewBox="0 0 320 320" className={className} aria-hidden="true">
      <defs>
        <pattern id={pattern} width="5" height="5" patternUnits="userSpaceOnUse">
          <circle cx="2.5" cy="2.5" r="1.45" fill="currentColor" />
        </pattern>
      </defs>
      <g fill="none" stroke="currentColor" strokeWidth="1.25">
        <circle cx="160" cy="160" r="123" strokeDasharray="1 4" />
        <path d="M160 14v34m0 224v34M14 160h34m224 0h34M61 61l17 17m164 164 17 17M259 61l-17 17M78 242l-17 17" />
        <path d="m160 19 9 15-9 15-9-15 9-15Zm0 252 9 15-9 15-9-15 9-15Z" />
        <path d="M108 193a70 70 0 0 0 99-84 71 71 0 1 1-99 84Z" />
      </g>
      <path fill={'url(#' + pattern + ')'} d="M129 98q4 27 31 31-27 4-31 31-4-27-31-31 27-4 31-31Z" />
    </svg>
  )
}

export function StatusTrack({ steps }) {
  return (
    <ol className="status-track" aria-label="Tahap pesanan">
      {steps.map(({ title, state }) => (
        <li key={title} data-state={state} aria-current={state === 'current' ? 'step' : undefined}>
          <span className="status-square" aria-hidden="true" />
          <span>{title}</span>
          {state === 'done' && <span className="sr-only"> (selesai)</span>}
        </li>
      ))}
    </ol>
  )
}

export function Receipt({ title = 'Rincian harga', rows, total, children }) {
  return (
    <section className="receipt">
      <h2 className="mono receipt-title">{title}</h2>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
        {total && (
          <div className="receipt-total">
            <dt>{total[0]}</dt>
            <dd>{total[1]}</dd>
          </div>
        )}
      </dl>
      {children}
    </section>
  )
}

export function Reveal({ children, className = '' }) {
  const ref = useRef(null)

  useEffect(() => {
    const element = ref.current
    if (!window.IntersectionObserver || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        element.dataset.reveal = 'visible'
        observer.disconnect()
      },
      { threshold: 0.08 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div ref={ref} className={`reveal ${className}`}>
      {children}
    </div>
  )
}

export function HeadlineWords({ text, delay = 0 }) {
  return text.split(' ').map((word, index, words) => (
    <span key={index} className="headline-word" style={{ '--word-delay': `${delay + index * 42}ms` }}>
      {word}
      {index < words.length - 1 ? ' ' : ''}
    </span>
  ))
}

const flow = ['Pesan', 'Bayar', 'Karya dikirim', 'Setujui']
const orderStage = { awaiting_payment: 1, in_progress: 2, revision_requested: 2, delivered: 3, completed: 4 }

export function OrderTrack({ status }) {
  if (!(status in orderStage)) return null
  return (
    <StatusTrack
      steps={flow.map((title, index) => ({
        title,
        state: index < orderStage[status] ? 'done' : index === orderStage[status] ? 'current' : 'pending',
      }))}
    />
  )
}
