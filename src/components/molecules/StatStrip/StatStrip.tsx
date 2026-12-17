import { cx } from '../../../utils/classNames'
import styles from './StatStrip.module.css'

type Stat = { value: string; label: string }

type StatStripProps = {
  stats: readonly Stat[]
  /** Names the strip for screen readers, e.g. what the figures are about. */
  label: string
  className?: string
}

// A few figures, each a value over what it counts, two to a row under a
// hairline. A description list, so each value stays paired with its label.
function StatStrip({ stats, label, className }: StatStripProps) {
  return (
    <dl className={cx(styles.strip, className)} aria-label={label}>
      {stats.map((stat) => (
        <div key={stat.label} className={styles.stat}>
          <dt className={styles.label}>{stat.label}</dt>
          <dd className={styles.value}>{stat.value}</dd>
        </div>
      ))}
    </dl>
  )
}

export default StatStrip
