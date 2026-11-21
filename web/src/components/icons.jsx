// Ikon garis sederhana (inline SVG), dekoratif → aria-hidden.

const base = {
  fill: 'none',
  stroke: 'currentColor',
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
}

export function CheckIcon({ className = 'size-4', strokeWidth = 2.5 }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={strokeWidth} {...base}>
      <path d="M5 12l5 5L20 7" />
    </svg>
  )
}

export function ShieldIcon({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={2} {...base}>
      <path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6l8-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  )
}

export function RefundIcon({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={2} {...base}>
      <path d="M3 12a9 9 0 1 0 3-6.7" />
      <path d="M3 4v5h5" />
    </svg>
  )
}

export function ClockIcon({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={2} {...base}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  )
}

export function ChatIcon({ className = 'size-7' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={2} {...base}>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z" />
    </svg>
  )
}

export function MenuIcon({ className = 'size-6' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={2} {...base}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

export function CloseIcon({ className = 'size-6' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={2} {...base}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  )
}

export function ChevronIcon({ className = 'size-5' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} strokeWidth={2} {...base}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  )
}

export const iconMap = {
  shield: ShieldIcon,
  refund: RefundIcon,
  clock: ClockIcon,
  chat: ChatIcon,
}
