import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../../utils/classNames'
import styles from './PrintTable.module.css'

/** Where a print lies on the table, in percent of the table, and its tilt. */
export type PrintPlacement = {
  x: number
  y: number
  /** Its width, in percent of the table's. */
  width: number
  /** Its tilt, in degrees. */
  rotate: number
  /** Which lies on top where prints overlap: higher is nearer. */
  layer: number
  /** Its width in the narrow, scrolling row, in percent of the row (default 80). */
  narrowWidth?: number
}

export type Print = {
  id: string
  caption: string
  /** The image or clip on the print. */
  media: ReactNode
  placement: PrintPlacement
}

type PrintTableProps = {
  prints: readonly Print[]
  /** Names the group for screen readers. */
  label: string
  className?: string
}

// Prints dropped on a table: each with a white border and a caption, lying
// at its own angle, overlapping the next. Hovering one, or focusing it
// (Tab, or a tap on a touch screen), straightens it and brings it to the
// top, so the part another print covers can be seen. Narrow, the prints
// lie in a row that scrolls sideways instead, still tilted.
function PrintTable({ prints, label, className }: PrintTableProps) {
  return (
    <div className={cx(styles.surface, className)}>
      <div className={styles.table} role="group" aria-label={label}>
        {prints.map(({ id, caption, media, placement }) => (
          <figure
            key={id}
            className={styles.print}
            data-testid={`print-${id}`}
            // A tab stop, so the covered part of a print can be brought
            // into view from the keyboard as well as the mouse.
            tabIndex={0}
            style={
              {
                '--x': `${placement.x}%`,
                '--y': `${placement.y}%`,
                '--w': `${placement.width}%`,
                '--rotate': `${placement.rotate}deg`,
                '--layer': placement.layer,
                '--narrow-w': `${placement.narrowWidth ?? 80}%`,
              } as CSSProperties
            }
          >
            <div className={styles.media}>{media}</div>
            <figcaption className={styles.caption}>{caption}</figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

export default PrintTable
