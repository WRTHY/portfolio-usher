import { useEffect, useRef } from 'react'
import type { CaseStudy } from '../../content/caseStudies'
import styles from './cases.module.css'

const PARTS = [
  { key: 'problem', label: 'Problem' },
  { key: 'approach', label: 'Approach' },
  { key: 'outcome', label: 'Outcome' },
  { key: 'futureIterations', label: 'Future iterations' },
] as const

const paragraphsOf = (text: string) =>
  text
    .split(/\n\s*\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)

type CaseReaderProps = {
  caseStudy: CaseStudy
  onClose: () => void
}

// A case study's full write-up, on a sheet of the footer's glass over the
// board. A native dialog, so Escape, focus and the page behind it are the
// browser's to look after.
function CaseReader({ caseStudy, onClose }: CaseReaderProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const { title, summary, highlights, phases } = caseStudy

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    const { overflow } = document.body.style
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = overflow
    }
  }, [])

  return (
    <dialog
      ref={ref}
      className={styles.reader}
      aria-labelledby="case-reader-title"
      // Closed first, removed after: closing is what hands focus back.
      onClose={onClose}
      // The dialog fills its box, so a click on it itself is on the backdrop.
      onClick={(event) => event.target === event.currentTarget && event.currentTarget.close()}
    >
      <div className={styles.page} data-testid="case-reader">
        <button type="button" className={styles.close} aria-label="Close case study" onClick={() => ref.current?.close()}>
          <CloseIcon />
        </button>
        <h3 id="case-reader-title">{title}</h3>
        <p className={styles.summary}>{summary}</p>
        <dl className={styles.figures} aria-label="Results">
          {highlights.map(({ value, label }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {phases && phases.length > 0 && (
          <ol className={styles.phases} aria-label="The framework, phase by phase">
            {phases.map(({ name, timeframe }) => (
              <li key={name}>
                {name}
                <small>{timeframe}</small>
              </li>
            ))}
          </ol>
        )}
        {PARTS.map(({ key, label }) => {
          const text = caseStudy[key]
          return (
            text && (
              <section key={key} className={styles.prose}>
                <h4>{label}</h4>
                {paragraphsOf(text).map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            )
          )
        })}
      </div>
    </dialog>
  )
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  )
}

export default CaseReader
