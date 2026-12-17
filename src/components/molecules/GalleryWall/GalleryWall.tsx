import type { CSSProperties, ReactNode } from 'react'
import { cx } from '../../../utils/classNames'
import styles from './GalleryWall.module.css'

/** Where a piece hangs on the wall, wide: on a 12-column grid. */
export type WallPlacement = {
  /** Its columns, as a grid-column value, e.g. '1 / 9'. */
  column: string
  /**
   * Its rows, as a grid-row value, e.g. '1 / 3' (default: the next free
   * place). Pin a piece that hangs beside earlier ones, since the grid only
   * places the rest forward, in reading order.
   */
  row?: string
  /** How far it hangs below the top of its row, in rem, for a salon hang. */
  drop?: number
  /** Its width when the wall is one column, in percent (default 100). */
  narrowWidth?: number
}

export type Piece = {
  id: string
  /** The placard's first line, in bold: the piece's name. */
  title: string
  /** The placard's smaller lines under the title. */
  details?: readonly string[]
  /** The image or clip in the frame. */
  media: ReactNode
  placement: WallPlacement
}

type GalleryWallProps = {
  pieces: readonly Piece[]
  /** Names the group for screen readers. */
  label: string
  className?: string
}

// Pieces hung like paintings: each in a cream mat inside a thin dark frame,
// casting a shadow on the wall, with a museum placard under it. Wide, a
// salon hang of mixed sizes on a 12-column grid, nothing overlapping, so
// every piece is seen whole without hovering. Narrow, one above another.
function GalleryWall({ pieces, label, className }: GalleryWallProps) {
  return (
    <div className={cx(styles.surface, className)}>
      <div className={styles.wall} role="group" aria-label={label}>
        {pieces.map(({ id, title, details = [], media, placement }) => (
          <figure
            key={id}
            className={styles.piece}
            data-testid={`piece-${id}`}
            style={
              {
                '--column': placement.column,
                '--row': placement.row ?? 'auto',
                '--drop': `${placement.drop ?? 0}rem`,
                '--narrow-w': `${placement.narrowWidth ?? 100}%`,
              } as CSSProperties
            }
          >
            <div className={styles.frame}>{media}</div>
            <figcaption className={styles.placard}>
              <b className={styles.title}>{title}</b>
              {details.map((line) => (
                <span key={line} className={styles.detail}>
                  {line}
                </span>
              ))}
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )
}

export default GalleryWall
