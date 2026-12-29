import { useId, useRef } from 'react'
import type { MouseEvent, ReactNode } from 'react'
import ExpandToggle from '../../components/atoms/ExpandToggle/ExpandToggle'
import Reveal from '../../components/atoms/Reveal/Reveal'
import { isRowToggleClick } from '../../utils/rowToggle'
import styles from './OpenItem.module.css'

type OpenItemProps = {
  id: string
  name: string
  /** Beside the name, quieter: where and when. */
  meta?: string
  /** One line, while it's closed. */
  line: string
  /** Shown above the name while it's closed. */
  picture?: ReactNode
  /** Always there, under the line. */
  link?: ReactNode
  open: boolean
  onToggle: () => void
  children: ReactNode
}

// One role or project. It opens like the rows on the live site: the same
// "+", the same fold, and a click anywhere on it. Open, it scrolls inside
// itself, so the wheel beside it stays put.
function OpenItem({ id, name, meta, line, picture, link, open, onToggle, children }: OpenItemProps) {
  const regionId = useId()
  const regionRef = useRef<HTMLDivElement>(null)

  const handleClick = (event: MouseEvent<HTMLElement>) => {
    if (isRowToggleClick(event.target, [regionRef.current])) onToggle()
  }

  return (
    <article
      className={styles.item}
      data-part="item"
      data-testid={`controller-${id}`}
      data-open={open || undefined}
      onClick={handleClick}
    >
      {picture && (
        <Reveal open={!open}>
          <div className={styles.picture}>{picture}</div>
        </Reveal>
      )}
      <div className={styles.head}>
        <h3 className={picture ? styles.small : undefined}>
          {name}
          {meta && <span>{meta}</span>}
        </h3>
        <ExpandToggle
          className={styles.toggle}
          expanded={open}
          onToggle={onToggle}
          controls={regionId}
          label={`Details: ${name}`}
        />
      </div>
      {/* The write-up says it in full. */}
      <Reveal open={!open}>
        <p className={styles.line}>{line}</p>
      </Reveal>
      {link}
      <Reveal id={regionId} ref={regionRef} open={open} className={styles.region}>
        <div className={styles.details}>{children}</div>
      </Reveal>
    </article>
  )
}

export default OpenItem
