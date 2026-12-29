import { useRef } from 'react'
import type { MouseEvent } from 'react'
import { links } from '../../content/links'
import { sections } from '../../content/navigation'
import { cx } from '../../utils/classNames'
import SpringName from './SpringName'
import { useSwell } from './useSwell'
import styles from './FooterSheet.module.css'

const work = [
  { label: 'LinkedIn', href: links.linkedin },
  { label: 'GitHub', href: links.github },
  { label: 'Resume', href: links.resume },
] as const

type FooterSheetProps = {
  onNavigate: (event: MouseEvent<HTMLAnchorElement>) => void
  /** The grip, or the strip at the bottom of a section, was pressed. */
  onToggle: () => void
}

// The footer: frosted glass that floats over the page and takes its light
// from whatever is behind it. sheetMotion.ts moves it; the strip shows its
// top edge at the bottom of every section.
function FooterSheet({ onNavigate, onToggle }: FooterSheetProps) {
  const ref = useRef<HTMLElement>(null)
  useSwell(ref)

  return (
    <>
      <div className={styles.shade} data-part="shade" />
      <button
        type="button"
        className={cx(styles.glass, styles.peek)}
        data-part="peek"
        aria-label="Open footer"
        onClick={onToggle}
      />
      <div className={styles.tray} data-part="tray">
        <footer ref={ref} className={cx(styles.glass, styles.sheet)} data-part="sheet" tabIndex={-1}>
          <button
            type="button"
            className={styles.grip}
            data-part="grip"
            aria-label="Raise or lower the footer"
            onClick={onToggle}
          />
          <div className={styles.reach}>
            <a className={styles.mail} href={`mailto:${links.email}`}>
              Email me
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 18 18 6M8 6h10v10" />
              </svg>
            </a>
            <p>{links.email}</p>
          </div>
          <div className={styles.columns}>
            <ul aria-label="On this page">
              {sections.map(({ id, label }) => (
                <li key={id}>
                  <a href={`#${id}`} data-swell onClick={onNavigate}>
                    {label}
                  </a>
                </li>
              ))}
            </ul>
            <ul aria-label="Work">
              {work.map(({ label, href }) => (
                <li key={label}>
                  <a href={href} data-swell target="_blank" rel="noopener noreferrer">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <p className={styles.signature}>
            <SpringName lines={['James', 'Usher']} />
          </p>
        </footer>
      </div>
    </>
  )
}

export default FooterSheet
