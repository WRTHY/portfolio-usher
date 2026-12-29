// Where everything sits on the drawn controller, and the views the camera
// moves between. Board units: x runs -1 to 1, y points up, and the jog
// wheels are centred on x = -DECK_X and DECK_X. shader.ts draws to the same
// numbers, so a change here needs the matching change there.

export const DECK_X = 0.65
export const JOG = { y: 0.1, r: 0.25 }
export const FADER = { y: -0.485, cap: 0.02, travel: 0.115 }
export const CUE = { x: 0.1, y: -0.026, w: 0.086, h: 0.044 }
/** A knob turns `max` radians each way from centre: 270 degrees in all. */
export const KNOB = { x: 0.1, y: 0.33, step: 0.125, r: 0.043, max: Math.PI * 0.75 }
export const VOLUME = { x: 0.1, low: -0.262, high: -0.108, pad: 0.034 }

const TOP_BAR = 66
const END_MARGIN = 56

/** The shade that quiets the board behind text: it falls along a direction,
 *  from an offset, by an amount. */
export type Shade = { x: number; y: number; offset: number; amount: number }

/** A camera view: its centre, half its visible width, and its shade. */
export type View = { x: number; y: number; half: number; shade: Shade }

export type ViewName = 'hero' | 'experience' | 'projects' | 'cases' | 'end'

/** The marker's angle for a wheel's first item, and its turn per item. */
export type Turn = { from: number; by: number }

export type Views = Record<ViewName, View> & { wide: boolean; left: Turn; right: Turn }

const NO_SHADE: Shade = { x: 0, y: 1, offset: 0, amount: 0 }
const shade = (x: number, y: number, offset: number, amount: number): Shade => ({ x, y, offset, amount })

/** The views for a screen, wide or narrow. */
export function viewsFor(width: number, height: number, jobs: number, works: number): Views {
  const aspect = height / width
  const wide = width > 760

  // The whole board, as large as fits under the top bar.
  const room = height - TOP_BAR - END_MARGIN
  const endHalf = Math.max(1.12, (0.56 * width) / (room - (wide ? 16 : 0)))
  const endMiddle = wide ? TOP_BAR + room / 2 : height / 2
  const end: View = {
    x: 0,
    y: (endMiddle - height / 2) / (width / (2 * endHalf)),
    half: endHalf,
    shade: NO_SHADE,
  }
  const left = { from: Math.PI / 2, by: -Math.PI / jobs }

  if (wide) {
    // Grows with the screen, so the crossfader stays the same modest size.
    const cases = Math.max(0.6, width / 2100)
    return {
      wide,
      left,
      right: { from: Math.PI / 2, by: Math.PI / works },
      hero: { x: 0, y: 0.07, half: Math.max(0.68, 0.36 / aspect), shade: NO_SHADE },
      experience: { x: -0.23, y: JOG.y - 0.012, half: 0.5, shade: shade(1, 0, -0.16, 0.99) },
      projects: { x: 0.23, y: JOG.y - 0.012, half: 0.5, shade: shade(-1, 0, -0.16, 0.99) },
      cases: { x: 0, y: FADER.y + 0.6 * cases * aspect, half: cases, shade: shade(0, 1, -3, 1) },
      end,
    }
  }

  const job = Math.max(0.36, 0.76 / aspect)
  return {
    wide,
    left,
    right: { from: Math.PI, by: -Math.PI / works },
    hero: { x: 0, y: 0, half: (0.55 / aspect) * 0.94, shade: NO_SHADE },
    experience: { x: -DECK_X, y: JOG.y - 0.5 * job * aspect, half: job, shade: shade(0, -1, -0.06, 1) },
    projects: { x: DECK_X, y: JOG.y + 0.9 * 0.3 * aspect, half: 0.3, shade: shade(0, 1, -0.46, 0.97) },
    cases: { x: 0, y: FADER.y + 0.62 * 0.27 * aspect, half: 0.27, shade: shade(0, 1, -3, 1) },
    end,
  }
}

/** Screen pixels per board unit in a view. */
export const scaleOf = (view: View, width: number) => width / (2 * view.half)
