import { useEffect, useRef, useState } from 'react'
import styles from './mixer.module.css'

/** A quick tap still shows for this long, in ms. */
const SHORTEST_PRESS = 130

// Nudge's press: quick down, a springy return, and purple while it's held.
// It only lights up; it doesn't go anywhere.
function CueButton({ label }: { label: string }) {
  const [down, setDown] = useState(false)
  const pressedAt = useRef(0)
  const timer = useRef<number>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const press = () => {
    window.clearTimeout(timer.current)
    pressedAt.current = performance.now()
    setDown(true)
  }
  const release = () => {
    window.clearTimeout(timer.current)
    const left = SHORTEST_PRESS - (performance.now() - pressedAt.current)
    timer.current = window.setTimeout(() => setDown(false), Math.max(0, left))
  }

  return (
    <button
      type="button"
      className={styles.cue}
      data-part="cue"
      data-down={down || undefined}
      aria-label={label}
      onPointerDown={(event) => !event.button && press()}
      onPointerUp={release}
      onPointerCancel={release}
      onPointerLeave={release}
      onBlur={release}
      onKeyDown={(event) => {
        if (event.key !== ' ' && event.key !== 'Enter') return
        event.preventDefault()
        if (!event.repeat) press()
      }}
      onKeyUp={release}
    />
  )
}

export default CueButton
