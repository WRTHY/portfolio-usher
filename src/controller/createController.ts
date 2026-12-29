import Lenis from 'lenis'
import { blendViews, viewAt } from './board/camera'
import type { Key } from './board/camera'
import { createFrameGovernor } from './board/frameGovernor'
import { CUE, DECK_X, FADER, JOG, KNOB, VOLUME, scaleOf, viewsFor } from './board/geometry'
import type { View, Views } from './board/geometry'
import { createBoard } from './board/renderer'
import { poseCard } from './cases/cardPose'
import { clamp, ease, turnBetween } from './lib/math'
import { createReadThrough } from './scroll/readThrough'
import { createThresholdScroll } from './scroll/thresholdScroll'
import { buildTrack, itemAt, lastStop, nearestItem, roomIds } from './scroll/track'
import type { Room, RoomId, Track } from './scroll/track'
import { PEEK, SHEET_LIP, createSheet } from './sheet/sheetMotion'

// Ties the pieces together: one loop drives the scroll, the camera, the drawn
// board and the content over it. It finds its elements by data-part (see
// ControllerPage), moves them itself every frame, and reports back only what
// React has to render.

/** How long a jump from the top bar takes, in ms. */
const HOP = 1000
const HOP_CLEAR = 160

type Options = {
  reducedMotion: boolean
  /** The code intro covers the page until enter(). */
  paused: boolean
  onSection: (id: RoomId | null) => void
  onFrontCard: (index: number) => void
  /** An open item was scrolled away from. */
  onLeaveReading: () => void
}

type Dial = { value: number; shown: number }
type Fade = { alpha: number; item: number; itemAlpha: number; from: number }
type Shown = { view: View; dials: number[] }

const isRoom = (id: string): id is RoomId => (roomIds as readonly string[]).includes(id)

export function createController(root: HTMLElement, options: Options) {
  const { reducedMotion: calm } = options
  const abort = new AbortController()
  const { signal } = abort
  const part = <T extends HTMLElement = HTMLElement>(name: string) => {
    const element = root.querySelector<T>(`[data-part="${name}"]`)
    if (!element) throw new Error(`The controller page has no "${name}" part`)
    return element
  }
  const parts = (name: string) => [...root.querySelectorAll<HTMLElement>(`[data-part="${name}"]`)]

  const canvas = part<HTMLCanvasElement>('board')
  const mixer = part('mixer')
  const peek = part('peek')
  const sheetElement = part('sheet')
  const tray = part('tray')
  const fader = part<HTMLInputElement>('fader')
  const faderRing = part('fader-ring')
  const cards = parts('card')
  const wheels = [part('wheel-left'), part('wheel-right')] as const
  const sections = {
    experience: part('experience'),
    projects: part('projects'),
    cases: part('cases'),
  }
  const pins = {
    experience: sections.experience.firstElementChild as HTMLElement,
    projects: sections.projects.firstElementChild as HTMLElement,
    cases: sections.cases.firstElementChild as HTMLElement,
  }
  const items = {
    experience: [...sections.experience.querySelectorAll<HTMLElement>('[data-part="item"]')],
    projects: [...sections.projects.querySelectorAll<HTMLElement>('[data-part="item"]')],
  }

  const touch = window.matchMedia('(hover: none)').matches
  const hovers = window.matchMedia('(hover: hover)')
  const board = createBoard(canvas)
  const governor = createFrameGovernor()

  const reading = createReadThrough(options.onLeaveReading)
  let modal = false
  const lenis = calm
    ? null
    : new Lenis({
        duration: 1.2,
        wheelMultiplier: 1.2,
        smoothWheel: true,
        virtualScroll: (data) => {
          if (data.event.type.includes('wheel') && !data.event.ctrlKey) {
            if (modal) return false
            if (!paused && !reading.onWheel(data.event as WheelEvent, data.deltaY)) return false
          }
          return scroll.onWheel(data)
        },
      })
  const scroll = createThresholdScroll({ lenis, touch })

  let paused = options.paused
  scroll.setPaused(paused)
  if (paused) lenis?.stop()

  let width = window.innerWidth
  let height = window.innerHeight
  let views: Views = viewsFor(width, height, items.experience.length - 1, items.projects.length - 1)
  let track: Track | null = null
  let keys: Key[] = []

  // Six knobs from their middle, two volume sliders from the bottom.
  const knobs: Dial[] = Array.from({ length: 6 }, () => ({ value: 0.5, shown: 0.5 }))
  const volumes: Dial[] = Array.from({ length: 2 }, () => ({ value: 0, shown: 0 }))

  // Redraw even though nothing moved (only matters for reduced motion, which
  // otherwise draws only when the scroll changes).
  let drawn = -1
  const redraw = () => (drawn = -1)

  const sheet = createSheet({
    sheet: sheetElement,
    peek,
    tray,
    shade: part('shade'),
    reducedMotion: calm,
    signal,
    onWheel: scroll.noteWheel,
    onChange: () => {
      scroll.spend()
      scroll.quiet(700)
      redraw()
    },
  })

  /* ---------- where things are ---------- */

  const pageTop = (element: Element) => element.getBoundingClientRect().top + window.scrollY

  const measure = () => {
    sheet.fitTray()
    width = document.documentElement.clientWidth
    height = pins.experience.offsetHeight || window.innerHeight
    views = viewsFor(width, height, items.experience.length - 1, items.projects.length - 1)
    const dwell = touch ? height * 0.6 : 0
    const room = (id: RoomId, n: number): Room => ({
      y: pageTop(sections[id]),
      step: (sections[id].offsetHeight - height - dwell) / (n - 1),
      n,
    })
    const rooms = {
      experience: room('experience', items.experience.length),
      projects: room('projects', items.projects.length),
      cases: room('cases', cards.length),
    }
    const sheetTop = pageTop(tray) + SHEET_LIP
    const floor = document.documentElement.scrollHeight - window.innerHeight
    const end = sheetTop + PEEK - window.innerHeight
    const cover = Math.min(sheetTop, floor)
    track = buildTrack(rooms, end, cover, dwell)
    scroll.setTrack(track, height)
    keys = [
      [0, views.hero],
      ...roomIds.flatMap((id): Key[] => [
        [rooms[id].y, views[id]],
        [lastStop(rooms[id]) + dwell, views[id]],
      ]),
      [end, views.end],
      [cover, views.end],
    ]

    // The transparent controls lie over the drawn ones.
    const place = (element: HTMLElement, view: View, x: number, y: number, w: number, h: number) => {
      const k = scaleOf(view, width)
      element.style.left = `${width / 2 + (x - view.x) * k}px`
      element.style.top = `${height / 2 - (y - view.y) * k}px`
      element.style.width = `${w * k}px`
      element.style.height = `${h * k}px`
    }
    place(wheels[0], views.experience, -DECK_X, JOG.y, JOG.r * 2, JOG.r * 2)
    place(wheels[1], views.projects, DECK_X, JOG.y, JOG.r * 2, JOG.r * 2)
    place(fader, views.cases, 0, FADER.y, (FADER.travel + FADER.cap) * 2, 0.09)
    place(faderRing, views.cases, 0, FADER.y, 0.3, 0.1)
    fader.style.setProperty('--cap-width', `${FADER.cap * 2 * scaleOf(views.cases, width)}px`)
    fader.style.setProperty('--cap-height', `${0.09 * scaleOf(views.cases, width)}px`)

    // The mixer's controls ride on the board, placed around the cue buttons.
    const k = scaleOf(views.hero, width)
    const put = (element: HTMLElement, x: number, y: number, w: number, h: number) => {
      element.style.left = `${x * k}px`
      element.style.top = `${(CUE.y - y) * k}px`
      element.style.width = `${w * k}px`
      element.style.height = `${h * k}px`
    }
    const side = (right: boolean) => (right ? 1 : -1)
    parts('cue').forEach((cue, i) => put(cue, side(i > 0) * CUE.x, CUE.y, CUE.w, CUE.h))
    parts('deck').forEach((deck, i) => put(deck, side(i > 0) * DECK_X, JOG.y, JOG.r * 2, JOG.r * 2))
    parts('knob').forEach((knob, i) =>
      put(knob, side(i > 2) * KNOB.x, KNOB.y - (i % 3) * KNOB.step, KNOB.r * 2.3, KNOB.r * 2.3),
    )
    parts('volume').forEach((volume, i) =>
      put(
        volume,
        side(i > 0) * VOLUME.x,
        (VOLUME.low + VOLUME.high) / 2,
        0.095,
        VOLUME.high - VOLUME.low + VOLUME.pad,
      ),
    )
    redraw()
  }

  /* ---------- getting around ---------- */

  // On a jump, everything passed on the way stays out of sight.
  let veil = 1
  let veilTo: number | null = null
  let hop: { to: number; started: number; from: Shown | null; landed: number } | null = null
  let shown: Shown | null = null

  const focus = (id: RoomId | 'top') => {
    const element = id === 'top' ? part('top') : sections[id]
    element.focus({ preventScroll: true })
  }

  const spotOf = (id: RoomId | 'top', item = 0) => {
    if (id === 'top' || !track) return 0
    return track.rooms[id].y + track.rooms[id].step * item
  }

  /** Straight there: the content clears, and the camera moves directly from
   *  this view to that one, not through the sections between. */
  const hopTo = (id: RoomId | 'top') => {
    measure()
    if (!track) return
    const to = spotOf(id)
    sheet.lower(false)
    if (Math.abs(window.scrollY - to) < 3 && !hop) return
    if (!calm && window.scrollY > track.end + 4) {
      sheetElement.dataset.gone = ''
      window.setTimeout(() => delete sheetElement.dataset.gone, 420)
    }
    if (calm) scroll.jump(to)
    else {
      hop = { to, started: performance.now(), from: null, landed: 0 }
      scroll.occupy(HOP + 250)
      scroll.quiet(HOP + 250)
      scroll.spend()
    }
    focus(id)
  }

  /** To one item of the section on screen. */
  const showItem = (id: RoomId, item: number) => {
    measure()
    const to = spotOf(id, item)
    veilTo = to
    scroll.travel(to, 1.3)
    if (id !== 'cases') focus(id)
  }

  const toggleSheet = () => {
    // Not while a jump is still clearing the old view.
    if (!track || (hop && !hop.from)) return
    if (sheet.up) return sheet.lower()
    if (window.scrollY < track.end - 4) return sheet.raise()
    const lower = window.scrollY > (track.end + track.cover) / 2
    scroll.spend()
    scroll.quiet(500, lower ? -1 : 1)
    scroll.travel(lower ? track.end : track.cover, 0.55)
  }

  // Turn a wheel by hand: the marker follows, and the page with it.
  wheels.forEach((wheel, i) => {
    const id = i === 0 ? 'experience' : 'projects'
    let angle = 0
    let y = 0
    const angleOf = (event: PointerEvent) => {
      const box = wheel.getBoundingClientRect()
      return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2)
    }
    wheel.addEventListener(
      'pointerdown',
      (event) => {
        if (event.button) return
        scroll.hold()
        angle = angleOf(event)
        y = window.scrollY
        wheel.setPointerCapture(event.pointerId)
        event.preventDefault()
      },
      { signal },
    )
    wheel.addEventListener(
      'pointermove',
      (event) => {
        if (!track || !wheel.hasPointerCapture(event.pointerId)) return
        const turn = turnBetween(angle, angleOf(event))
        angle += turn
        const room = track.rooms[id]
        y = clamp(y - (turn / (i === 0 ? views.left : views.right).by) * room.step, room.y, lastStop(room))
        scroll.jump(y)
      },
      { signal },
    )
    wheel.addEventListener('pointerup', () => scroll.release(true), { signal })
    wheel.addEventListener('pointercancel', () => scroll.release(false), { signal })
  })

  fader.addEventListener('pointerdown', scroll.hold, { signal })
  for (const name of ['pointerup', 'pointercancel'] as const) {
    window.addEventListener(name, () => scroll.held && scroll.release(name === 'pointerup'), { signal })
  }
  fader.addEventListener(
    'input',
    () => track && scroll.jump(track.rooms.cases.y + Number(fader.value) * track.rooms.cases.step),
    { signal },
  )

  window.addEventListener('touchstart', scroll.touchStart, { passive: true, signal })
  window.addEventListener('touchend', scroll.touchEnd, { passive: true, signal })
  window.addEventListener('wheel', scroll.wheelStarted, { passive: true, signal })

  /* ---------- the light ---------- */

  // It trails the cursor; with no cursor (touch) it drifts on its own.
  const aim = { x: 0, y: 0, on: false }
  const lamp = { x: 0.3, y: 0.1 }
  let glow = 0
  let flash = 0
  let spin = 0
  if (calm) glow = 1

  window.addEventListener(
    'pointermove',
    (event) => {
      if (!hovers.matches || event.pointerType === 'touch') return
      const unit = Math.min(width, window.innerHeight)
      aim.x = (event.clientX - width / 2) / unit
      aim.y = (window.innerHeight / 2 - event.clientY) / unit
      aim.on = true
      if (calm) redraw()
    },
    { passive: true, signal },
  )

  /* ---------- painting ---------- */

  const fades: Record<RoomId, Fade> = {
    experience: { alpha: 0, item: -1, itemAlpha: 1, from: 1 },
    projects: { alpha: 0, item: -1, itemAlpha: 1, from: 1 },
    cases: { alpha: 0, item: -1, itemAlpha: 1, from: 1 },
  }
  let painted = 0
  let front = -1

  const paintBoard = (y: number, t: number, { rooms }: Track) => {
    let view = viewAt(keys, y, calm)
    const job = itemAt(rooms.experience, y)
    const work = itemAt(rooms.projects, y)
    const song = clamp((y - rooms.cases.y) / rooms.cases.step, 0, cards.length - 1)

    // Idle, the wheels turn slowly; they come to rest as Experience arrives.
    const away = ease(clamp(y / rooms.experience.y))
    const drift = (spin % (Math.PI * 2)) * (1 - away)
    const lean = scroll.flex * 0.3
    const { left, right } = views
    const rightWay = Math.sign(right.by)
    let dials = [
      left.from + left.by * job - drift - (job > rooms.experience.n - 1.02 ? lean : 0),
      left.from - drift,
      right.from + right.by * work - drift + (work > rooms.projects.n - 1.02 ? lean * rightWay : 0),
      right.from - drift,
      song / (cards.length - 1) + (song > cards.length - 1.02 ? scroll.flex * 0.035 : 0),
    ]
    // On a hop they glide from where they were.
    if (hop?.from) {
      const { from } = hop
      const k = ease(clamp((t - hop.landed) / (HOP - HOP_CLEAR)))
      view = blendViews(from.view, view, k)
      dials = dials.map((dial, i) => from.dials[i] + (dial - from.dials[i]) * k)
    }
    shown = { view, dials }

    // A level bar flickers a little, like sound.
    const level = (value: number, phase: number) =>
      calm
        ? value
        : clamp(
            value *
              (1 + 0.05 * Math.sin(t / 170 + phase) * Math.sin(t / 610 + phase) + 0.025 * Math.sin(t / 83 + phase)),
          )
    board.draw({
      view,
      lamp,
      glow: 0.35 + 0.65 * glow,
      flash,
      dials,
      blades: [-scroll.free[0], scroll.free[1] * rightWay],
      levels: [level(volumes[0].shown, 0), level(volumes[1].shown, 2)],
      volumes: [volumes[0].shown, volumes[1].shown],
      knobs: knobs.map((knob) => (knob.shown * 2 - 1) * KNOB.max),
    })

    const seen = clamp(1 - view.shade.amount * 1.6)
    const k = scaleOf(view, width)
    mixer.style.opacity = String(seen)
    mixer.style.visibility = seen > 0.02 ? 'visible' : 'hidden'
    mixer.style.transform =
      `translate(${width / 2 - view.x * k}px, ${window.innerHeight / 2 - (CUE.y - view.y) * k}px) ` +
      `scale(${k / scaleOf(views.hero, width)})`
    return song
  }

  // One set of content at a time. Fades run on their own short clock; scroll
  // only decides what should be showing.
  const paintContent = (y: number, t: number, { rooms, dwell }: Track) => {
    const dt = clamp((t - painted) / 1000, 0, 0.05)
    painted = t
    const heading = scroll.busy && !hop ? scroll.goal : y
    for (const id of roomIds) {
      const room = rooms[id]
      const fade = fades[id]
      const style = pins[id].style
      const last = lastStop(room) + dwell
      const off = y < room.y ? y - room.y : y > last ? y - last : 0
      const far = Math.abs(off) / height
      const coming = heading >= room.y - 2 && heading <= last + 2
      const on = calm ? far < 0.5 : far < (coming || touch ? 0.14 : 0.02)
      fade.alpha = calm ? Number(on) : clamp(fade.alpha + (on ? dt / 0.22 : -dt / 0.14))
      const alpha = ease(fade.alpha) * veil
      style.opacity = String(alpha)
      style.visibility = alpha > 0.004 ? '' : 'hidden'
      style.transform = off ? `translateY(${off}px)` : ''
      if (id === 'cases') continue

      const wanted = nearestItem(room, heading)
      if (calm || fade.alpha === 0 || fade.item < 0) {
        fade.item = wanted
        fade.itemAlpha = 1
      } else if (fade.item !== wanted) {
        fade.itemAlpha -= dt / 0.11
        if (fade.itemAlpha <= 0) {
          fade.from = Math.sign(wanted - fade.item)
          fade.item = wanted
          fade.itemAlpha = 0
        }
      } else fade.itemAlpha = Math.min(1, fade.itemAlpha + dt / 0.2)

      const itemAlpha = ease(clamp(fade.itemAlpha))
      items[id].forEach((item, i) => {
        const now = i === fade.item
        item.toggleAttribute('data-now', now)
        item.style.visibility = now ? '' : 'hidden'
        item.style.opacity = String(now ? itemAlpha : 0)
        item.style.transform = now && itemAlpha < 1 ? `translateY(${(1 - itemAlpha) * 14 * fade.from}px)` : ''
      })

      // An open item closes once the page has moved on from it.
      const open = reading.scroller
      if (open && sections[id].contains(open) && (items[id][fade.item] !== open || fade.alpha === 0)) {
        reading.set(null)
        options.onLeaveReading()
      }
    }
  }

  const paint = (y: number, t: number) => {
    if (!track) return
    const song = paintBoard(y, t, track)
    paintContent(y, t, track)

    // The fixed edge hands over to the real sheet on the last view. They look
    // the same, so the swap can't be seen.
    const own = sheet.up || y >= track.end - 1
    peek.style.visibility = own ? 'hidden' : ''
    sheetElement.style.visibility = own ? '' : 'hidden'

    cards.forEach((card, i) => poseCard(card, i - song, views.wide, calm))
    if (Math.round(song) !== front) {
      front = Math.round(song)
      options.onFrontCard(front)
    }
    if (!scroll.held && Math.abs(Number(fader.value) - song) > 0.002) fader.value = String(song)
  }

  /* ---------- the loop ---------- */

  let frameId = 0
  let previous = performance.now()
  let lastY = window.scrollY
  let section: RoomId | null | undefined

  const frame = (t: number) => {
    lenis?.raf(t)
    if (hop) {
      if (!hop.from && t - hop.started > HOP_CLEAR) {
        hop.from = shown
        hop.landed = t
        veil = 0
        scroll.jump(hop.to)
        lastY = hop.to
      } else if (hop.from && t - hop.landed > HOP - HOP_CLEAR) hop = null
    }
    const coarser = calm ? null : governor.frame(t - previous)
    if (coarser) board.setScale(coarser)
    const dt = clamp((t - previous) / 1000, 0, 0.05)
    const y = window.scrollY
    const dy = y - lastY
    previous = t
    lastY = y

    if (!calm) {
      if (y < height * 0.2) spin += dt * 0.35
      if (!scroll.busy) veilTo = null
      const hide = hop
        ? !hop.from || t - hop.landed < HOP * 0.55
        : veilTo !== null && Math.abs(y - veilTo) > height * 0.14
      veil += ((hide ? 0 : 1) - veil) * (1 - Math.exp(-dt * (hide ? 14 : 11)))
      flash *= Math.pow(0.16, dt)
      if (!paused) glow += (1 - glow) * dt * 2.2
      scroll.tick(t, dt, y, dy)
      for (const dial of [...knobs, ...volumes]) dial.shown += (dial.value - dial.shown) * (1 - Math.exp(-dt * 16))
    }
    if (!aim.on) {
      const stretch = Math.min(width / Math.min(width, window.innerHeight), 1.5)
      aim.x = Math.cos(t / 2900) * 0.36 * stretch
      aim.y = Math.sin(t / 2100) * 0.42
    }
    const follow = calm ? 1 : 1 - Math.pow(0.012, dt)
    lamp.x += (aim.x - lamp.x) * follow
    lamp.y += (aim.y - lamp.y) * follow

    if (!calm || y !== drawn) {
      paint(y, t)
      drawn = y
    }

    if (track) {
      const { rooms, end } = track
      // The whole board is no section, so nothing is selected there.
      const current =
        y > end - height * 0.4 ? null : (roomIds.findLast((id) => y >= rooms[id].y - height * 0.4) ?? null)
      root.toggleAttribute('data-below-hero', y > rooms.experience.y - height * 0.4)
      if (current !== section) {
        section = current
        options.onSection(current)
      }
    }
    frameId = requestAnimationFrame(frame)
  }

  const refit = () => {
    board.resize()
    measure()
  }
  refit()
  window.addEventListener('resize', refit, { signal })
  window.addEventListener('load', measure, { signal })
  document.fonts?.ready.then(() => !signal.aborted && measure())
  frameId = requestAnimationFrame(frame)

  return {
    hopTo,
    /** For a link inside the page: true when it was one of its sections. */
    followHash(hash: string) {
      const id = hash.replace(/^#/, '')
      const target = id === 'case-studies' ? 'cases' : id
      if (target !== 'top' && !isRoom(target)) return false
      hopTo(target)
      return true
    },
    showItem,
    showCard: (index: number) => scroll.travel(spotOf('cases', index), 1),
    toggleSheet,
    /** Knobs run 0 to 5 (left channel first), volumes 0 to 1. */
    setDial(kind: 'knob' | 'volume', index: number, value: number) {
      const dial = (kind === 'knob' ? knobs : volumes)[index]
      dial.value = value
      if (calm) {
        dial.shown = value
        redraw()
      }
    },
    /** The open item, which the wheel then scrolls; null when none is. */
    setReading: (scroller: HTMLElement | null) => reading.set(scroller),
    /** Something modal is over the page and scrolls by itself. */
    setModal(value: boolean) {
      modal = value
    },
    /** The code intro is over: the board lights up and the page can move. */
    enter() {
      if (!paused) return
      paused = false
      scroll.setPaused(false)
      flash = calm ? 0 : 1
      lenis?.start()
    },
    destroy() {
      abort.abort()
      cancelAnimationFrame(frameId)
      scroll.destroy()
      lenis?.destroy()
    },
  }
}

export type Controller = ReturnType<typeof createController>
