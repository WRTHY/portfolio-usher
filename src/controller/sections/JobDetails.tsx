import { remainingStack } from '../../content/experience'
import type { ExperienceEntry } from '../../content/experience'
import styles from './details.module.css'

// A role opened: the full line, what was done, the frameworks with what each
// tested, then the rest of the stack.
function JobDetails({ entry }: { entry: ExperienceEntry }) {
  const more = remainingStack(entry)
  return (
    <>
      <p>{entry.impact}</p>
      <ul className={styles.points} aria-label={`What I did as ${entry.role}`}>
        {entry.details.map((detail) => (
          <li key={detail}>{detail}</li>
        ))}
      </ul>
      {entry.keyTools.length > 0 && (
        <ul className={styles.tools} aria-label={`Key tools as ${entry.role}`}>
          {entry.keyTools.map(({ tool, scope }) => (
            <li key={tool}>
              {tool}
              <small>{scope}</small>
            </li>
          ))}
        </ul>
      )}
      {more.length > 0 && (
        <p className={styles.more}>
          <span>Also in the stack</span> {more.join(', ')}
        </p>
      )}
      <p>
        <a className={styles.link} href={entry.companyUrl} target="_blank" rel="noopener noreferrer">
          {entry.company}
        </a>
      </p>
    </>
  )
}

export default JobDetails
