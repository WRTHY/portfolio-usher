import { useEffect, useEffectEvent, useState } from 'react'
import { hero, resultLine } from '../../content/hero'
import { clamp } from '../lib/math'
import styles from './CodeIntro.module.css'

const NOISE = '!<>-_\\/[]{}=+*^?#%&$'
const NOISE_LENGTH = 14

// When each part appears, in ms.
const META_AT = 260
const FIRST_LINE_AT = 520
const LINE_EVERY = 250
const LINE_TAKES = 300
const SUMMARY_AT = 2030
const DONE_AT = 2750

const { command, workers, results, duration } = hero.run

/** A line mid-reveal: what's settled, then a few characters of noise. */
function scramble(text: string, progress: number, tick: number) {
  const settled = Math.floor(progress * text.length)
  const noise = [...text.slice(settled, settled + NOISE_LENGTH)]
    .map((letter, i) => (letter === ' ' ? ' ' : NOISE[(tick * 7 + i * 13 + settled * 5) % NOISE.length]))
    .join('')
  return [text.slice(0, settled), noise] as const
}

type CodeIntroProps = {
  /** Called once, when it finishes or is skipped. */
  onDone: () => void
}

// The test run that plays before the page, as on the live site. A click or
// any key skips it.
function CodeIntro({ onDone }: CodeIntroProps) {
  const [elapsed, setElapsed] = useState(0)
  const [done, setDone] = useState(false)

  const finish = useEffectEvent(() => {
    setDone(true)
    onDone()
  })

  useEffect(() => {
    if (done) return
    const started = performance.now()
    let frameId = requestAnimationFrame(function frame(t) {
      const now = Math.max(0, t - started)
      setElapsed(now)
      if (now >= DONE_AT) finish()
      else frameId = requestAnimationFrame(frame)
    })
    const skip = () => finish()
    window.addEventListener('keydown', skip)
    window.addEventListener('pointerdown', skip)
    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('keydown', skip)
      window.removeEventListener('pointerdown', skip)
    }
  }, [done])

  return (
    <div className={styles.intro} data-testid="code-intro" data-done={done || undefined} aria-hidden="true">
      <div className={styles.run}>
        <p>
          $ <b>{command}</b>
        </p>
        <p>
          {elapsed >= META_AT && `Running ${results.length} tests using ${workers}`}
        </p>
        <ol>
          {results.map((result, i) => {
            const progress = clamp((elapsed - FIRST_LINE_AT - i * LINE_EVERY) / LINE_TAKES)
            if (progress === 0) return null
            const passed = progress === 1
            const [settled, noise] = scramble(resultLine(result), progress, Math.floor(elapsed / 30))
            return (
              <li key={result.strong} data-passed={passed || undefined}>
                <svg viewBox="0 0 16 30">
                  <path d="M2 16l4 4 8-9" />
                </svg>
                {passed ? (
                  <span>
                    {result.text}
                    <b>{result.strong}</b>
                  </span>
                ) : (
                  <span>
                    {settled}
                    <i>{noise}</i>
                  </span>
                )}
              </li>
            )
          })}
        </ol>
        <p className={styles.summary}>{elapsed >= SUMMARY_AT && `${results.length} passed (${duration})`}</p>
      </div>
      <button type="button" tabIndex={-1} className={styles.skip}>
        Skip intro
      </button>
    </div>
  )
}

export default CodeIntro
