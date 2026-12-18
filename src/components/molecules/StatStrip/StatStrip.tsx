import { cx } from '../../../utils/classNames'
import styles from './StatStrip.module.css'

type Stat = { value: string; label: string }

type StatStripProps = {
  stats: readonly Stat[]
  /** Names the strip for screen readers, e.g. what the figures are about. */
  label: string
  /** Where the figures come from: each card then links there, in a new tab. */
  href?: string
  /** Names that place in each card's link, after its figure. */
  hrefLabel?: string
  className?: string
}

// A few figures, each a value over what it counts, in its own small card:
// two to a row, four once there's room. A description list, so each value
// stays paired with its label. Given a source, the whole card is a link to
// it (the value's link, stretched over the card), named by its figure.
function StatStrip({ stats, label, href, hrefLabel, className }: StatStripProps) {
  return (
    <div className={cx(styles.surface, className)}>
      <dl className={styles.strip} aria-label={label}>
        {stats.map((stat) => (
          <div key={stat.label} className={cx(styles.stat, href && styles.linked)}>
            <dt className={styles.label}>{stat.label}</dt>
            <dd className={styles.value}>
              {href ? (
                <a
                  className={styles.link}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={[`${stat.value} ${stat.label}`, hrefLabel].filter(Boolean).join(': ')}
                >
                  {stat.value}
                </a>
              ) : (
                stat.value
              )}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default StatStrip
