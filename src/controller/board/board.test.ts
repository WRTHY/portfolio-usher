import { describe, expect, it } from 'vitest'
import { blendViews, viewAt } from './camera'
import type { Key } from './camera'
import { COARSEST, createFrameGovernor } from './frameGovernor'
import { DECK_X, FADER, JOG, scaleOf, viewsFor } from './geometry'
import type { View } from './geometry'
import { fragmentShader, uniformNames } from './shader'

const screens = [
  [1440, 900],
  [1920, 1080],
  [1024, 700],
  [390, 844],
] as const

/** Where a board position lands on a screen, in px. */
const onScreen = (view: View, x: number, y: number, [width, height]: readonly [number, number]) => {
  const k = scaleOf(view, width)
  return { x: width / 2 + (x - view.x) * k, y: height / 2 - (y - view.y) * k }
}

describe('viewsFor', () => {
  it.each(screens)('at %i by %i each wheel is on its own side and the slider is in view', (width, height) => {
    const screen = [width, height] as const
    const views = viewsFor(width, height, 4, 3)
    const left = onScreen(views.experience, -DECK_X, JOG.y, screen)
    const right = onScreen(views.projects, DECK_X, JOG.y, screen)
    expect(left.x).toBeLessThanOrEqual(width / 2)
    expect(right.x).toBeGreaterThanOrEqual(width / 2)
    const slider = onScreen(views.cases, 0, FADER.y, screen)
    expect(slider.x).toBeCloseTo(width / 2)
    expect(slider.y).toBeGreaterThan(height / 2)
    expect(slider.y).toBeLessThan(height)
  })

  it.each(screens)('at %i by %i the last view holds the whole board', (width, height) => {
    const { end } = viewsFor(width, height, 4, 3)
    for (const x of [-1, 1]) {
      const edge = onScreen(end, x, 0, [width, height]).x
      expect(edge).toBeGreaterThan(0)
      expect(edge).toBeLessThan(width)
    }
  })

  it('turns each wheel half way round from its first item to its list', () => {
    const { left, right } = viewsFor(1440, 900, 4, 3)
    expect(left.by * 4).toBeCloseTo(-Math.PI)
    expect(right.by * 3).toBeCloseTo(Math.PI)
  })
})

describe('camera', () => {
  const views = viewsFor(1440, 900, 4, 3)
  const keys: Key[] = [
    [0, views.hero],
    [1000, views.experience],
    [2000, views.experience],
    [3000, views.projects],
  ]

  it('is exactly at a view when the scroll is at its place, and holds it across a section', () => {
    const { x, y, half } = views.hero
    expect(viewAt(keys, 0)).toMatchObject({ x, y, half, shade: { amount: 0 } })
    expect(viewAt(keys, 1500)).toEqual(views.experience)
    expect(viewAt(keys, 9999).x).toBeCloseTo(views.projects.x)
  })

  it('pulls back in the middle of a long move', () => {
    const halfway = blendViews(views.experience, views.projects, 0.5)
    expect(halfway.half).toBeGreaterThan(views.experience.half)
    // Two opposite shades never show at once.
    expect(halfway.shade.amount).toBeCloseTo(0)
  })

  it('cuts instead of moving when asked to', () => {
    expect(viewAt(keys, 400, true).x).toBeCloseTo(views.hero.x)
    expect(viewAt(keys, 600, true).x).toBeCloseTo(views.experience.x)
  })
})

describe('shader', () => {
  it('declares every uniform the renderer sets', () => {
    for (const name of uniformNames) expect(fragmentShader).toMatch(new RegExp(`uniform [^;]*\\b${name}\\b`))
  })
})

describe('createFrameGovernor', () => {
  const after = (frames: number[]) => {
    const governor = createFrameGovernor()
    return frames.map((ms) => governor.frame(ms)).filter((scale) => scale !== null)
  }

  it('leaves a board that keeps up alone, whatever one long frame does', () => {
    expect(after([16, 16, 900, 16, 33, 16])).toEqual([])
  })

  it('draws coarser when frames stay slow, further the slower they are, down to a floor', () => {
    const [mild] = after([50, 50, 50, 50])
    const [harsh] = after([400, 400, 400, 400])
    expect(mild).toBeLessThan(1)
    expect(harsh).toBeLessThan(mild)
    expect(Math.min(...after(Array(40).fill(1000)))).toBe(COARSEST)
  })
})
