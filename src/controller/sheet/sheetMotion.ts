// The footer as a sheet that slides over whatever is on screen: nothing
// behind it moves, and lowering it returns to the same spot. It works on any
// page; the controller also scrolls to the same element at its very end.

/** How much of the sheet shows at the bottom of every section, in px. */
export const PEEK = 26
const OPEN_MS = 425
const CLOSE_MS = 260
/** Room above the sheet in its tray, so its shadow isn't cut off. */
export const SHEET_LIP = 60
const WHEEL_TO_LOWER = 50
const DRAG_TO_LOWER = 36

type Options = {
  /** The sheet itself. */
  sheet: HTMLElement
  /** The strip that shows at the bottom of every section. */
  peek: HTMLElement
  /** The sheet's place in the page, which keeps its height while it's up. */
  tray: HTMLElement
  /** The dim layer behind it. */
  shade: HTMLElement
  reducedMotion: boolean
  signal: AbortSignal
  onChange?: () => void
  onWheel?: () => void
}

const SCROLL_KEYS = ['Escape', 'PageUp', 'PageDown', 'Home', 'End', 'ArrowUp', 'ArrowDown']

export function createSheet({ sheet, peek, tray, shade, reducedMotion, signal, onChange, onWheel }: Options) {
  let up = false
  let leaving = false
  let pull = 0
  let pulledAt = 0
  let finger = 0

  const slide = (from: number, to: number, ms: number, easing: string) =>
    sheet.animate([{ transform: `translateY(${from}px)` }, { transform: `translateY(${to}px)` }], {
      duration: reducedMotion ? 1 : ms,
      easing,
      fill: 'forwards',
    })

  const fitTray = () => {
    if (up) tray.style.height = `${sheet.offsetHeight + SHEET_LIP}px`
  }

  const raise = () => {
    if (up) return
    up = true
    leaving = false
    pull = 0
    fitTray()
    sheet.dataset.over = ''
    sheet.style.visibility = ''
    shade.dataset.on = ''
    sheet.focus({ preventScroll: true })
    slide(sheet.offsetHeight - PEEK, 0, OPEN_MS, 'cubic-bezier(.22,.9,.24,1)')
    onChange?.()
  }

  /** `restoreFocus` puts focus back on the strip that opened it. */
  const lower = (restoreFocus = true) => {
    if (!up || leaving) return
    leaving = true
    delete shade.dataset.on
    onChange?.()
    const motion = slide(0, sheet.offsetHeight - PEEK, CLOSE_MS, 'cubic-bezier(.4,0,.2,1)')
    motion.finished
      .then(() => {
        if (signal.aborted) return
        up = leaving = false
        delete sheet.dataset.over
        tray.style.height = ''
        for (const animation of sheet.getAnimations()) animation.cancel()
        onChange?.()
        if (restoreFocus) {
          peek.style.visibility = ''
          peek.focus({ preventScroll: true })
        }
      })
      .catch(() => {})
  }

  // While it's up, a scroll either way lowers it instead of moving the page.
  window.addEventListener(
    'wheel',
    (event) => {
      if (!up || event.ctrlKey) return
      event.preventDefault()
      event.stopImmediatePropagation()
      const t = performance.now()
      if (t - pulledAt > 300) pull = 0
      pulledAt = t
      pull += event.deltaY
      onWheel?.()
      if (Math.abs(pull) > WHEEL_TO_LOWER) lower()
    },
    { capture: true, passive: false, signal },
  )
  window.addEventListener('touchstart', (event) => (finger = event.touches[0].clientY), {
    capture: true,
    passive: true,
    signal,
  })
  window.addEventListener(
    'touchmove',
    (event) => {
      if (!up) return
      if (event.cancelable) event.preventDefault()
      event.stopImmediatePropagation()
      if (Math.abs(event.touches[0].clientY - finger) > DRAG_TO_LOWER) lower()
    },
    { capture: true, passive: false, signal },
  )
  window.addEventListener(
    'keydown',
    (event) => {
      if (!up) return
      const onControl = event.target instanceof Element && event.target.closest('a, button')
      if (!SCROLL_KEYS.includes(event.key) && !(event.key === ' ' && !onControl)) return
      event.preventDefault()
      event.stopImmediatePropagation()
      lower()
    },
    { capture: true, signal },
  )
  shade.addEventListener('click', () => lower(), { signal })

  // The edge catches the light where the cursor is.
  window.addEventListener(
    'pointermove',
    (event) => {
      if (event.pointerType === 'touch') return
      for (const element of [peek, sheet]) {
        const box = element.getBoundingClientRect()
        const near = Math.max(0, 1 - Math.abs(event.clientY - box.top) / (window.innerHeight * 0.4))
        element.style.setProperty('--mx', `${Math.round(event.clientX - box.left)}px`)
        element.style.setProperty('--my', `${Math.round(event.clientY - box.top)}px`)
        element.style.setProperty('--hot', near.toFixed(2))
      }
    },
    { passive: true, signal },
  )

  return {
    raise,
    lower,
    fitTray,
    get up() {
      return up
    },
  }
}

export type Sheet = ReturnType<typeof createSheet>
