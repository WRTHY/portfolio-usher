import { useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { KNOB } from '../board/geometry'
import { clamp, turnBetween } from '../lib/math'
import { dialStep } from './dialKeys'
import styles from './mixer.module.css'

type KnobProps = {
  label: string
  /** Called with 0 to 1 as it turns. */
  onChange?: (value: number) => void
  defaultValue?: number
}

// A knob turned round its centre: drag in a circle, use the arrow keys, or
// double click to centre it. The board draws its face; this is the part you
// hold.
function Knob({ label, onChange, defaultValue = 0.5 }: KnobProps) {
  const [value, setValue] = useState(defaultValue)
  const [held, setHeld] = useState(false)
  const grab = useRef({ angle: 0, value })

  const set = (next: number) => {
    const clean = clamp(next)
    setValue(clean)
    onChange?.(clean)
  }

  const read = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left - box.width / 2
    const y = event.clientY - box.top - box.height / 2
    return { angle: Math.atan2(x, -y), reach: Math.hypot(x, y) / box.width }
  }

  return (
    <div
      className={styles.knob}
      data-part="knob"
      data-held={held || undefined}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={(event) => {
        if (event.button) return
        grab.current = { angle: read(event).angle, value }
        event.currentTarget.setPointerCapture(event.pointerId)
        setHeld(true)
      }}
      onPointerMove={(event) => {
        if (!event.currentTarget.hasPointerCapture(event.pointerId)) return
        const { angle, reach } = read(event)
        const turn = turnBetween(grab.current.angle, angle)
        grab.current.angle = angle
        // Too close to the centre, an angle means nothing.
        if (reach > 0.12) set(value + turn / (KNOB.max * 2))
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => {
        // It was a page scroll, not a turn.
        setHeld(false)
        set(grab.current.value)
      }}
      onDoubleClick={() => set(0.5)}
      onKeyDown={(event: KeyboardEvent) => {
        const step = dialStep(event.key)
        if (step === undefined) return
        event.preventDefault()
        set(value + step)
      }}
    />
  )
}

export default Knob
