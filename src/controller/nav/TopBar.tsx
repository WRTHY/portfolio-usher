import type { MouseEvent, ReactNode } from 'react'
import { sections } from '../../content/navigation'
import type { SectionId } from '../../content/navigation'
import styles from './TopBar.module.css'

const icons: Record<SectionId, ReactNode> = {
  experience: (
    <>
      <rect x="3" y="7.5" width="18" height="12.5" rx="2.4" />
      <path d="M8.5 7.5V6a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v1.5M3 12.8h18M12 11.6v2.6" />
    </>
  ),
  projects: <path d="M12 3.5 21 8.3l-9 4.8-9-4.8zM3.6 12.6 12 17l8.4-4.4M3.6 16.6 12 21l8.4-4.4" />,
  'case-studies': (
    <>
      <path d="M19 10.5V8l-5-5H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h4M13.6 3.2V8.3H19" />
      <circle cx="16" cy="16" r="3.4" />
      <path d="m18.6 18.6 2.6 2.6" />
    </>
  ),
}

type TopBarProps = {
  /** The section on screen: its icon gives way to its name. Null for none. */
  current: SectionId | null
  onNavigate: (event: MouseEvent<HTMLAnchorElement>) => void
}

// The name, an icon per section, and the role. No box and no highlight: the
// section you're in is the one spelled out.
function TopBar({ current, onNavigate }: TopBarProps) {
  return (
    <header className={styles.bar}>
      <h1 className={styles.name}>
        <a href="#top" onClick={onNavigate}>
          James Usher
        </a>
      </h1>
      <nav className={styles.menu} aria-label="Main">
        {sections.map(({ id, label }) => (
          <a
            key={id}
            href={`#${id}`}
            aria-label={label}
            aria-current={current === id ? 'true' : undefined}
            onClick={onNavigate}
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {icons[id]}
            </svg>
            <span className={styles.label} aria-hidden="true">
              <b>{label}</b>
            </span>
            <i className={styles.hint} aria-hidden="true">
              {label}
            </i>
          </a>
        ))}
      </nav>
      <p className={styles.role}>
        QA Lead / <br />
        Senior SDET
        <small>Chicago, IL</small>
      </p>
    </header>
  )
}

export default TopBar
