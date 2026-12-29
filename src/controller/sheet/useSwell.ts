import { useEffect } from 'react'
import type { RefObject } from 'react'
import { clamp } from '../lib/math'

const REACH = 130
const GROWTH = 0.24

/** Links marked data-swell inside the element grow slightly toward the
 *  cursor: the nearer it is, the larger the link. Only with a mouse or pen,
 *  and not with reduced motion. */
export function useSwell(ref: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = ref.current
    if (!root || window.matchMedia('(prefers-reduced-motion: reduce), (hover: none)').matches) return
    const abort = new AbortController()
    const { signal } = abort
    const links = () => [...root.querySelectorAll<HTMLElement>('[data-swell]')]
    const rest = () => links().forEach((link) => (link.style.transform = ''))

    window.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerType === 'touch') return
        const top = root.getBoundingClientRect().top
        if (event.clientY < top - REACH || top > window.innerHeight) return
        const all = links()
        // Measured on the parent, which the growing doesn't move.
        const boxes = all.map((link) => link.parentElement!.getBoundingClientRect())
        all.forEach((link, i) => {
          const dx = event.clientX - (boxes[i].left + link.offsetWidth / 2)
          const dy = event.clientY - (boxes[i].top + boxes[i].height / 2)
          const near = Math.pow(clamp(1 - Math.hypot(dx, dy * 1.6) / REACH), 1.4)
          link.style.transform = near
            ? `translateX(${clamp(dx * 0.08, -3, 3) * near}px) scale(${1 + GROWTH * near})`
            : ''
        })
      },
      { passive: true, signal },
    )
    document.documentElement.addEventListener('pointerleave', rest, { signal })
    return () => {
      abort.abort()
      rest()
    }
  }, [ref])
}
