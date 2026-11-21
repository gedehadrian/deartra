import { useEffect } from 'react'
import 'lenis/dist/lenis.css'

export default function SmoothScroll() {
  useEffect(() => {
    const media = window.matchMedia('(pointer: fine) and (hover: hover) and (prefers-reduced-motion: no-preference)')
    let scroll

    async function update() {
      if (!media.matches || navigator.maxTouchPoints > 0) {
        scroll?.destroy()
        scroll = undefined
        return
      }
      const { default: Lenis } = await import('lenis')
      if (active && media.matches && !scroll) scroll = new Lenis({ autoRaf: true, syncTouch: false })
    }

    let active = true
    update()
    media.addEventListener('change', update)
    return () => {
      active = false
      media.removeEventListener('change', update)
      scroll?.destroy()
    }
  }, [])
  return null
}
