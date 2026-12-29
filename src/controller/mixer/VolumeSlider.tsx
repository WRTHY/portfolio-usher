import { useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { VOLUME } from '../board/geometry'
import { clamp } from '../lib/math'
import { dialStep } from './dialKeys'
import styles from './mixer.module.css'

/** How much of the control's height the cap travels. */
const RUN = (VOLUME.high - VOLUME.low) / (VOLUME.high - VOLUME.low + VOLUME.pad)

type VolumeSliderProps = {
  label: string
  /** Called with 0 to 1 as it moves. */
  onChange?: (value: number) => void
}

// A vertical slider that starts at the bottom. Pressing away from its cap
// brings the cap there; double click drops it back to zero. The board draws
// its track and cap.
function VolumeSlider({ label, onChange }: VolumeSliderProps) {
  const [value, setValue] = useState(0)
  const [held, setHeld] = useState(false)
  const offset = useRef(0)

  const set = (next: number) => {
    const clean = clamp(next)
    setValue(clean)
    onChange?.(clean)
  }

  /** The pointer's distance below the middle, in slider lengths. */
  const read = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    return (event.clientY - box.top - box.height / 2) / (box.height * RUN)
  }

  return (
    <div
      className={styles.volume}
      data-part="volume"
      data-held={held || undefined}
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-orientation="vertical"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(value * 100)}
      onPointerDown={(event) => {
        if (event.button) return
        const at = read(event)
        const pressed = clamp(0.5 - at)
        const start = Math.abs(pressed - value) > 0.12 ? pressed : value
        if (start !== value) set(start)
        offset.current = start + at
        event.currentTarget.setPointerCapture(event.pointerId)
        setHeld(true)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) set(offset.current - read(event))
      }}
      onPointerUp={() => setHeld(false)}
      onPointerCancel={() => setHeld(false)}
      onDoubleClick={() => set(0)}
      onKeyDown={(event) => {
        const step = dialStep(event.key)
        if (step === undefined) return
        event.preventDefault()
        set(value + step)
      }}
    />
  )
}

export default VolumeSlider
