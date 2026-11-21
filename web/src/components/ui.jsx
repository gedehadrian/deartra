import { cloneElement } from 'react'
import { Link } from 'react-router-dom'
import { Eyebrow } from './print.jsx'

function ButtonContents({ children, loading }) {
  return (
    <>
      <span className="print-button-mark" aria-hidden="true">
        {loading ? <Spinner className="size-4" /> : '/'}
      </span>
      <span className="print-button-label">{children}</span>
      <span className="print-button-arrow" aria-hidden="true">
        ↗
      </span>
    </>
  )
}

export function Button({
  variant = 'primary',
  className = '',
  loading = false,
  disabled,
  type = 'button',
  children,
  ...props
}) {
  return (
    <button
      {...props}
      type={type}
      className={`print-button print-button--${variant} ${className}`}
      disabled={loading || disabled}
      aria-busy={loading || undefined}
    >
      <ButtonContents loading={loading}>{children}</ButtonContents>
      {loading && (
        <span className="sr-only" role="status">
          Sedang diproses…
        </span>
      )}
    </button>
  )
}

export function LinkButton({ to, variant = 'primary', className = '', children, ...props }) {
  return (
    <Link {...props} to={to} className={`print-button print-button--${variant} ${className}`}>
      <ButtonContents>{children}</ButtonContents>
    </Link>
  )
}

export function Spinner({ className = 'size-6' }) {
  return (
    <svg
      className={`animate-spin motion-reduce:animate-none ${className}`}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity=".3" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" />
    </svg>
  )
}

export function Field({ label, hint, error, children, htmlFor }) {
  const messageId = hint || error ? `${htmlFor}-message` : undefined
  return (
    <div className="grid min-w-0 gap-2">
      <label htmlFor={htmlFor} className="mono">
        {label}
      </label>
      {cloneElement(children, { 'aria-describedby': messageId, 'aria-invalid': error ? true : undefined })}
      {(error || hint) && (
        <p id={messageId} className={`text-sm ${error ? 'font-semibold text-ink' : 'text-muted'}`}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function Input({ prefix, className = '', ...props }) {
  const input = <input {...props} className={`print-input ${className}`} />
  if (!prefix) return input
  return (
    <div className="prefixed-input">
      <span aria-hidden="true">{prefix}</span>
      {input}
    </div>
  )
}

export function Textarea({ className = '', ...props }) {
  return <textarea {...props} className={`print-input min-h-28 ${className}`} />
}

export function Select({ children, className = '', ...props }) {
  return (
    <select {...props} className={`print-input ${className}`}>
      {children}
    </select>
  )
}

export function Card({ className = '', children, ...props }) {
  return (
    <div {...props} className={`surface p-5 sm:p-6 ${className}`}>
      {children}
    </div>
  )
}

export function Badge({ tone = 'gray', children }) {
  return <span className={`print-badge print-badge--${tone}`}>{children}</span>
}

export function StatusBadge({ map, value }) {
  const item = map[value] ?? { label: value, tone: 'gray' }
  return <Badge tone={item.tone}>{item.label}</Badge>
}

export function Alert({ tone = 'red', children }) {
  return (
    <div role={tone === 'red' ? 'alert' : 'status'} className={`print-alert print-alert--${tone}`}>
      <span className="print-alert-mark" aria-hidden="true">
        {tone === 'green' ? '✓' : '!'}
      </span>
      <div>{children}</div>
    </div>
  )
}

export function PageHeader({ title, subtitle, action, section }) {
  return (
    <header className="page-header">
      <div className="min-w-0">
        {section && <Eyebrow>{section}</Eyebrow>}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="mt-3 max-w-xl text-body">{subtitle}</p>}
      </div>
      {action}
    </header>
  )
}

export function EmptyState({ title, body, action }) {
  return (
    <Card className="empty-state">
      <h2 className="font-display text-2xl font-bold">{title}</h2>
      {body && <p className="max-w-md text-body">{body}</p>}
      {action}
    </Card>
  )
}

export function Loading() {
  return (
    <div className="flex items-center justify-center gap-3 py-20" role="status">
      <Spinner className="size-5" />
      <span className="mono">Memuat…</span>
    </div>
  )
}
