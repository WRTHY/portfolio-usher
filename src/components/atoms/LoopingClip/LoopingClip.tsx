import usePrefersReducedMotion from '../../../hooks/usePrefersReducedMotion'
import { cx } from '../../../utils/classNames'
import styles from './LoopingClip.module.css'

type LoopingClipProps = {
  src: string
  /** A still of the clip: shown while it loads, and in its place under reduced motion. */
  poster: string
  /** What the clip shows, for screen readers (and the still's alt text). */
  label: string
  width: number
  height: number
  className?: string
}

// A short silent clip that plays on a loop, in a frame like FramedImage's.
// Someone who has asked for reduced motion gets its still instead: no
// video element at all, so nothing can start moving.
function LoopingClip({ src, poster, label, width, height, className }: LoopingClipProps) {
  const prefersReducedMotion = usePrefersReducedMotion()

  return (
    <div className={cx(styles.frame, className)}>
      {prefersReducedMotion ? (
        <img src={poster} alt={label} width={width} height={height} loading="lazy" />
      ) : (
        <video
          src={src}
          poster={poster}
          aria-label={label}
          width={width}
          height={height}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
        />
      )}
    </div>
  )
}

export default LoopingClip
