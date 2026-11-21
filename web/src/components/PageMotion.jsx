import { useEffect, useRef, ViewTransition } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

export function PageMotion({ children, className = '' }) {
  const { pathname, hash } = useLocation()
  const navigationType = useNavigationType()
  const quiet = /^\/(?:bayar-simulasi|pesanan|studio|admin)(?:\/|$)/.test(pathname)

  const previousPath = useRef(null)

  useEffect(() => {
    if (previousPath.current !== pathname && navigationType !== 'POP' && !hash)
      window.scrollTo({ top: 0, behavior: 'instant' })
    previousPath.current = pathname
  }, [pathname, hash, navigationType])

  const transition = quiet ? 'none' : 'page-print'
  return (
    <ViewTransition default="none" enter={transition} exit={transition} update={transition}>
      <main id="konten" tabIndex={-1} className={`${className} ${quiet ? 'transaction-page' : ''}`}>
        {children}
      </main>
    </ViewTransition>
  )
}
