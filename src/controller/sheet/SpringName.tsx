import { useEffect, useRef } from 'react'
import usePrefersReducedMotion from '../../hooks/usePrefersReducedMotion'
import { clamp } from '../lib/math'
import styles from './SpringName.module.css'

const STIFFNESS = 120
const DAMPING = 13

type SpringNameProps = {
  /** One word per line, spread edge to edge. */
  lines: readonly string[]
}

// The name, large and stacked, at one weight throughout. Letters spring up
// as the cursor passes and lean a little toward it. With no cursor (touch) a
// slow wave runs through them instead. Works on any page; it only runs while
// it's on screen.
function SpringName({ lines }: SpringNameProps) {
  const ref = useRef<HTMLSpanElement>(null)
  const reducedMotion = usePrefersReducedMotion()

  useEffect(() => {
    const root = ref.current
    if (!root || reducedMotion) return
    const abort = new AbortController()
    const { signal } = abort
    const hovers = window.matchMedia('(hover: hover)')
    const cursor = { x: -1e4, y: -1e4 }
    const letters = [...root.querySelectorAll<HTMLElement>('[data-letter]')].map((box) => ({
      box,
      ink: box.firstElementChild as HTMLElement,
      column: Number(box.dataset.letter),
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
    }))
    let frameId = 0
    let previous = 0

    const frame = (t: number) => {
      const step = clamp((t - previous) / 1000, 0, 0.05) / 2
      previous = t
      const em = parseFloat(getComputedStyle(root).fontSize)
      const boxes = letters.map((letter) => letter.box.getBoundingClientRect())
      letters.forEach((letter, i) => {
        const box = boxes[i]
        const dx = cursor.x - box.left - box.width / 2
        const dy = cursor.y - box.top - box.height / 2
        const near = Math.exp(-Math.pow(dx / (em * 1.15), 2) - Math.pow(dy / (em * 1.5), 2))
        const x = clamp(dx * 0.16, -0.07 * em, 0.07 * em) * near
        let y = -near * 0.21 * em
        if (!hovers.matches) {
          y = Math.min(y, -Math.pow(Math.max(0, Math.cos(t / 1100 - letter.column * 0.6)), 4) * 0.17 * em)
        }
        for (let k = 0; k < 2; k++) {
          letter.vx += ((x - letter.x) * STIFFNESS - letter.vx * DAMPING) * step
          letter.vy += ((y - letter.y) * STIFFNESS - letter.vy * DAMPING) * step
          letter.x += letter.vx * step
          letter.y += letter.vy * step
        }
        const still = Math.abs(letter.x) + Math.abs(letter.y) + Math.abs(letter.vy) < 0.05
        letter.ink.style.transform = still ? '' : `translate(${letter.x.toFixed(2)}px, ${letter.y.toFixed(2)}px)`
      })
      frameId = requestAnimationFrame(frame)
    }

    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frameId)
      if (!entry.isIntersecting) return
      previous = performance.now()
      frameId = requestAnimationFrame(frame)
    })
    observer.observe(root)

    const follow = (event: PointerEvent) => {
      cursor.x = event.clientX
      cursor.y = event.clientY
    }
    const leave = () => {
      cursor.x = cursor.y = -1e4
    }
    window.addEventListener('pointermove', follow, { passive: true, signal })
    window.addEventListener('pointerdown', follow, { passive: true, signal })
    document.documentElement.addEventListener('pointerleave', leave, { signal })
    for (const name of ['pointerup', 'pointercancel'] as const) {
      window.addEventListener(name, (event) => event.pointerType === 'touch' && leave(), { signal })
    }
    return () => {
      abort.abort()
      observer.disconnect()
      cancelAnimationFrame(frameId)
    }
  }, [reducedMotion])

  return (
    <>
      <span className={styles.srOnly}>{lines.join(' ')}</span>
      <span ref={ref} className={styles.name} aria-hidden="true">
        {lines.map((line) => (
          <span key={line} className={styles.line}>
            {[...line].map((letter, i) => (
              <b key={i} data-letter={i}>
                <i>{letter}</i>
              </b>
            ))}
          </span>
        ))}
      </span>
    </>
  )
}

export default SpringName
