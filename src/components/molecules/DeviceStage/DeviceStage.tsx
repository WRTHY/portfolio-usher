import type { CSSProperties } from 'react'
import { cx } from '../../../utils/classNames'
import styles from './DeviceStage.module.css'

/** A screenshot: the image, its size (so its space is held before it loads) and what it shows. */
export type Screen = {
  id: string
  src: string
  width: number
  height: number
  alt: string
}

/** A desktop screenshot, shown in a window with a title bar. */
export type WindowScreen = Screen & {
  /** The window's title bar text. Decorative: the alt says what it shows. */
  title: string
}

type DeviceStageProps = {
  /** The window in front, left. */
  front: WindowScreen
  /** The window behind it, top right. */
  back: WindowScreen
  /** The phone, over the front window's corner. */
  phone: Screen
  /** A small, already-blurred image, stretched into a glow behind everything. Decorative. */
  glow: string
  /** Names the group for screen readers. */
  label: string
  className?: string
}

function Window({ screen, className }: { screen: WindowScreen; className: string }) {
  return (
    <div className={cx(styles.window, className)} data-testid={`screen-${screen.id}`}>
      <div className={styles.titleBar} aria-hidden="true">
        <i />
        <i />
        <i />
        <span>{screen.title}</span>
      </div>
      <img src={screen.src} alt={screen.alt} width={screen.width} height={screen.height} loading="lazy" />
    </div>
  )
}

// One composed scene: a desktop window in front, another behind it, a phone
// over the front one's corner, and a soft glow behind them all. Only the
// screens and their shadows: no captions. Narrow, the screens stack, the
// phone centred under the windows.
function DeviceStage({ front, back, phone, glow, label, className }: DeviceStageProps) {
  return (
    <div className={cx(styles.surface, className)}>
      <div className={styles.stage} role="group" aria-label={label}>
        <div className={styles.glow} aria-hidden="true" style={{ '--glow': `url('${glow}')` } as CSSProperties} />
        {/* In reading order, front first; the layers come from the CSS. */}
        <Window screen={front} className={styles.front} />
        <Window screen={back} className={styles.back} />
        <div className={styles.phone} data-testid={`screen-${phone.id}`}>
          <img src={phone.src} alt={phone.alt} width={phone.width} height={phone.height} loading="lazy" />
        </div>
      </div>
    </div>
  )
}

export default DeviceStage
