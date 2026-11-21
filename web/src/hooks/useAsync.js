// Muat data async: const { data, error, loading, reload } = useAsync(() => api.fn(id), [id])
import { useCallback, useEffect, useState } from 'react'

export function useAsync(fn, deps = []) {
  const [state, setState] = useState({ data: undefined, error: null, loading: true })

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const run = useCallback(fn, deps)

  const reload = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: null }))
    try {
      const data = await run()
      setState({ data, error: null, loading: false })
      return data
    } catch (error) {
      setState((s) => ({ ...s, error, loading: false }))
      return undefined
    }
  }, [run])

  useEffect(() => {
    reload()
  }, [reload])

  return { ...state, reload }
}

// Jalankan aksi (tombol) dengan status busy & error: const [act, busy, error] = useAction()
export function useAction() {
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const act = useCallback(async (key, fn) => {
    setBusy(key)
    setError('')
    try {
      return await fn()
    } catch (err) {
      setError(err.message || 'Terjadi kesalahan')
      return undefined
    } finally {
      setBusy(null)
    }
  }, [])
  return [act, busy, error, setError]
}
