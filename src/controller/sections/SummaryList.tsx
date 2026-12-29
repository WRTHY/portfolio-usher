import styles from './SummaryList.module.css'

type SummaryListProps = {
  label: string
  rows: readonly { id: string; name: string; detail: string }[]
  onPick: (index: number) => void
}

// The last thing in a section: all of its items at once. A row goes back to
// its item.
function SummaryList({ label, rows, onPick }: SummaryListProps) {
  return (
    <ul className={styles.list} aria-label={label} data-part="item">
      {rows.map(({ id, name, detail }, i) => (
        <li key={id}>
          <button type="button" onClick={() => onPick(i)}>
            <b>{name}</b>
            <span>{detail}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}

export default SummaryList
