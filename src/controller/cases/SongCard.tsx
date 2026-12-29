import { FaPlus } from 'react-icons/fa6'
import type { CaseStudy } from '../../content/caseStudies'
import styles from './cases.module.css'

type SongCardProps = {
  caseStudy: CaseStudy
  front: boolean
  onOpen: () => void
  /** A card at the side was clicked: bring it to the front. */
  onBringForward: () => void
}

// One case study as a song to pick: its figure, large, and what it measures.
// The front one opens its write-up. From the keyboard any of them does.
function SongCard({ caseStudy, front, onOpen, onBringForward }: SongCardProps) {
  const [headline] = caseStudy.highlights
  return (
    <button
      type="button"
      className={styles.card}
      data-part="card"
      data-front={front || undefined}
      data-testid={`controller-card-${caseStudy.id}`}
      aria-label={`Read case study: ${caseStudy.title}`}
      onClick={(event) => {
        if (!front) onBringForward()
        if (front || event.detail === 0) onOpen()
      }}
    >
      <FaPlus className={styles.plus} aria-hidden="true" />
      <strong>{headline.value}</strong>
      <span>{headline.label}</span>
    </button>
  )
}

export default SongCard
