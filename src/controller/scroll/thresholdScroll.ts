import type Lenis from 'lenis'
import type { VirtualScrollData } from 'lenis'
import { clamp } from '../lib/math'
import { createPushReader } from './pushReader'
import { roomIds, spanAt } from './track'
import type { Track } from './track'

// Between sections, scroll is a threshold and not a position. The page holds
// still at a section's edge while a push builds strain; past the threshold it
// glides all the way to the next section by itself. Inside a section, one
// push moves one item, which then locks in while the glide finishes. Pushes
// made during a hold are kept, not dropped, so a real swipe always leads to
// a move.

const SECTION_SECONDS = 1.5
const ITEM_SECONDS = 1
const SHEET_SECONDS = 0.5
/** An item stays put this long after arriving, in ms. */
const LOCK = 700
/** How long a section's edge holds before a push can leave it, in ms. */
const HOLD = { light: 400, firm: 900 }
/** How hard a push has to be to leave a section, in wheel pixels. */
const THRESHOLD = { light: 90, firm: 160 }
const ITEM_PUSH = 60
const SHEET_PUSH = 50

type Options = {
  /** Null for reduced motion: the page then scrolls natively. */
  lenis: Lenis | null
  touch: boolean
}

export function createThresholdScroll({ lenis, touch }: Options) {
  const pushes = createPushReader()
  let track: Track | null = null
  let height = 1

  let direction = 1
  let paused = false
  let held = false
  let loose = false
  let wheeled = false
  let touching = false
  let fingerFrom = -1

  let busy = false
  let busyTimer: number | undefined
  let goal = 0

  let deaf = 0
  let lockedUntil = 0
  let landed = 0
  let openUntil = 0
  let idle = 0
  let lastPush = 0
  let strain = 0
  let shove = 0
  let count = 0
  let edge = ''

  // What the wheels show of a push that hasn't moved the page yet.
  let flex = 0
  let whirl = 0
  const free: [number, number] = [0, 0]

  const position = () => lenis?.targetScroll ?? window.scrollY

  // From rest, a move gathers slowly and takes a long time to land.
  const goTo = (y: number, seconds: number, moving = false) => {
    if (!lenis) window.scrollTo({ top: y, behavior: 'instant' })
    else
      lenis.scrollTo(y, {
        duration: seconds,
        easing: moving ? (t) => 1 - Math.pow(1 - t, 3.4) : (t) => 1 - Math.pow(1 - Math.pow(t, 1.7), 3),
      })
  }

  const setBusy = (ms: number) => {
    busy = true
    window.clearTimeout(busyTimer)
    busyTimer = window.setTimeout(() => (busy = false), ms)
  }

  const travel = (y: number, seconds: number, moving = false) => {
    goal = y
    setBusy(seconds * 1000 + 80)
    goTo(y, seconds, moving)
  }

  const clearPush = () => {
    strain = shove = count = 0
  }

  const spend = (t: number, size?: number) => {
    clearPush()
    pushes.spend(t, size)
  }

  // Moves if enough has been pushed and the hold is over. Also asked every
  // frame, so a kept push goes through on time.
  const act = (t: number) => {
    if (!lenis || !track || t < deaf || t - lastPush > 600) return
    const y = lenis.targetScroll
    const span = spanAt(track, y)
    if (span < 0) return
    const down = (shove || strain) > 0
    const { spans } = track

    if (Math.abs(y - spans[span][down ? 1 : 0]) < 3) {
      const next = spans[span + (down ? 1 : -1)]
      const firm = down && span > 0 ? 'firm' : 'light'
      if (!next || !strain || t - landed < HOLD[firm]) return
      if (Math.abs(strain) < THRESHOLD[firm] && count < 2) return
      direction = down ? 1 : -1
      spend(t)
      deaf = t + SECTION_SECONDS * 1000 + 50
      travel(next[down ? 0 : 1], SECTION_SECONDS)
      return
    }

    const id = roomIds[span - 1]
    if (!id || Math.abs(shove) < ITEM_PUSH || t < lockedUntil) return
    const room = track.rooms[id]
    const to = room.y + clamp(Math.round((y - room.y) / room.step) + (down ? 1 : -1), 0, room.n - 1) * room.step
    direction = down ? 1 : -1
    spend(t)
    lockedUntil = t + LOCK
    if (spans[span].includes(to)) landed = t
    travel(to, ITEM_SECONDS, lenis.isScrolling === 'smooth')
  }

  /** Lenis's virtualScroll option: false keeps an event from moving the page. */
  const onWheel = ({ event, deltaY }: VirtualScrollData): boolean => {
    if (!lenis || !track || paused || event.ctrlKey || !deltaY || !event.type.includes('wheel')) return true
    // When it was sent, not when it was handled: a busy page hands them over
    // late and in clumps, which would look like pauses between pushes.
    const t = event.timeStamp
    const y = lenis.targetScroll
    const size = Math.abs(deltaY)
    const span = spanAt(track, y)
    const stop = () => event.cancelable && event.preventDefault()

    // The sheet follows the scroll directly. Coming back up, it always stops
    // on the whole board.
    if (y > track.end + 3 && t >= deaf && deltaY < 0 && y + deltaY * 1.3 < track.end) {
      stop()
      pushes.touch(t)
      direction = -1
      spend(t, size)
      deaf = t + 950
      travel(track.end, 0.45, true)
      return false
    }
    if (span < 0 && t >= deaf) {
      pushes.touch(t)
      busy = false
      direction = Math.sign(deltaY)
      wheeled = true
      return true
    }
    if (span < 0 && y > track.end && t < deaf && !busy) {
      pushes.touch(t)
      return true
    }

    stop()
    const push = pushes.read(size, t, deaf, lockedUntil)
    if (!push) return false

    const down = deltaY > 0
    const atEdge = Math.abs(y - (track.spans[span]?.[down ? 1 : 0] ?? Infinity)) < 3
    const key = `${span}${down ? 'down' : 'up'}${atEdge}`
    if (key !== edge || (t - lastPush > 1500 && !atEdge)) {
      edge = key
      clearPush()
    }
    lastPush = t

    // From the whole board the sheet follows the scroll, once it's clearly a
    // push and not the end of a glide.
    if (span === track.spans.length - 1 && down) {
      if (push.fresh) strain = 0
      strain += deltaY
      if (strain < SHEET_PUSH) return false
      strain = 0
      busy = false
      direction = 1
      wheeled = true
      return true
    }

    if (atEdge) {
      if (!track.spans[span + (down ? 1 : -1)]) return false
      if (push.fresh || !count) count++
      strain += deltaY
      whirl = clamp(whirl + deltaY * 0.006, -5, 5)
    } else shove += deltaY
    act(t)
    return false
  }

  // Coming to rest: as soon as the wheel goes quiet, the glide already under
  // way bends toward the right stop, so a move is one long motion instead of
  // a stop and a restart.
  const settle = (y: number, moving = false) => {
    if (!lenis || !track || touching || held || busy || paused) return
    const { stops, gates, spans, end, dwell } = track
    for (let i = 1; i < stops.length; i++) {
      const before = stops[i - 1]
      const after = stops[i]
      if (y <= before + 2 || y >= after - 2) continue
      const t = performance.now()
      const gate = gates.includes(before)
      const slack = before === end ? height * 0.1 : Math.min(height, after - before) * 0.16
      let to: number
      if (loose) to = y - before > (after - before) / 2 ? after : before
      else if (direction < 0) to = after - y > slack ? before : after
      else {
        let give = slack
        if (gate) {
          const again = t < openUntil || Math.abs(fingerFrom - before) < 6
          give = touch ? (again ? 60 : dwell + slack) : height * 0.3
        }
        to = y - before > give ? after : before
        if (gate) openUntil = to === before ? t + 8000 : 0
      }
      if (spans.some((span) => span.includes(to))) {
        landed = t
        strain = count = 0
      }
      loose = false
      const seconds = before === end ? SHEET_SECONDS : Math.abs(to - y) > height * 0.6 ? 1.4 : ITEM_SECONDS
      travel(to, seconds, moving)
      return
    }
  }

  return {
    onWheel,
    travel,
    spend: (t = performance.now()) => spend(t),
    /** Ignores the wheel for a while. */
    quiet(ms: number, dir?: number) {
      deaf = Math.max(deaf, performance.now() + ms)
      if (dir) direction = dir
    },
    /** Goes there at once. */
    jump(y: number) {
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true })
      else window.scrollTo({ top: y, behavior: 'instant' })
    },
    /** Marks the page as moving on its own, without a goal of its own. */
    occupy(ms: number) {
      setBusy(ms)
      wheeled = false
    },
    setTrack(next: Track, viewHeight: number) {
      track = next
      height = viewHeight
    },
    setPaused(value: boolean) {
      paused = value
    },
    /** A wheel or the crossfader is held: nothing settles until it's let go. */
    hold() {
      held = true
      busy = false
    },
    release(dropped: boolean) {
      held = false
      loose = dropped
      busy = false
      idle = 0
    },
    touchStart() {
      touching = true
      fingerFrom = window.scrollY
    },
    touchEnd() {
      touching = false
    },
    /** Notes a wheel event something else dealt with. */
    noteWheel() {
      pushes.touch(performance.now())
    },
    wheelStarted() {
      idle = 0
      loose = false
    },
    get held() {
      return held
    },
    get busy() {
      return busy
    },
    /** Where the page is on its way to. */
    get goal() {
      return goal
    },
    /** How far the marker leans at a section's edge, 0 to 1. */
    get flex() {
      return flex
    },
    /** Extra turn on each wheel's blades, from pushes at an edge. */
    free: free as Readonly<[number, number]>,
    tick(t: number, dt: number, y: number, dy: number) {
      if (!lenis || !track) return
      if (Math.abs(dy) > 0.5) direction = Math.sign(dy)
      act(t)
      if (wheeled && t - pushes.last > 140) {
        wheeled = false
        settle(position(), true)
      }
      const { gates, dwell, rooms } = track
      const gate = gates.findIndex((g) => y > g - 4 && y < g + Math.max(4, dwell))
      const deep = touch && gate >= 0 ? clamp((y - gates[gate]) / (dwell || 1)) : 0
      if (gate >= 0 && touch) whirl = clamp(whirl + dy * 0.006, -5, 5)
      strain *= Math.exp(-dt * 0.3)
      const lean = gate < 0 ? 0 : Math.max(clamp(strain / THRESHOLD.firm), deep)
      flex += (lean - flex) * (1 - Math.exp(-dt * 3.2))
      if (gate === 0 || gate === 1) free[gate] += whirl * dt
      else if (y < rooms.experience.y + 4) {
        free[0] += whirl * dt
        free[1] += whirl * dt
      } else if (Math.abs(y - rooms.projects.y) < 4) free[1] += whirl * dt
      whirl *= Math.exp(-dt * 1.5)
      if (Math.abs(dy) < 0.4) {
        idle += dt
        if (idle > 0.13 && idle < 0.4) settle(y)
      } else idle = 0
    },
    destroy() {
      window.clearTimeout(busyTimer)
    },
  }
}

export type ThresholdScroll = ReturnType<typeof createThresholdScroll>
