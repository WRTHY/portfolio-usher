import { clamp, ease } from '../lib/math'
import type { View } from './geometry'

/** A view the camera has reached by a scroll position. */
export type Key = readonly [scroll: number, view: View]

const mix = (a: number, b: number, k: number) => a + (b - a) * k

/** Between two views, pulling back a little on long moves. */
export function blendViews(from: View, to: View, k: number): View {
  if (from === to) return from
  const distance = Math.hypot(to.x - from.x, to.y - from.y)
  // Two opposite shades never blend: one fades out, then the other in.
  const both = from.shade.amount > 0 && to.shade.amount > 0
  const side = both ? (k < 0.5 ? from.shade : to.shade) : from.shade.amount > 0 ? from.shade : to.shade
  return {
    x: mix(from.x, to.x, k),
    y: mix(from.y, to.y, k),
    half: from.half * Math.pow(to.half / from.half, k) * (1 + Math.sin(k * Math.PI) * Math.min(0.5, distance * 0.55)),
    shade: {
      ...side,
      amount: both
        ? side.amount * Math.pow(Math.abs(k - 0.5) * 2, 0.7)
        : mix(from.shade.amount, to.shade.amount, k),
    },
  }
}

/** The camera's view at a scroll position. `cut` jumps between views instead
 *  of moving, for reduced motion. */
export function viewAt(keys: readonly Key[], scroll: number, cut = false): View {
  let i = 1
  while (i < keys.length - 1 && scroll > keys[i][0]) i++
  const [start, from] = keys[i - 1]
  const [end, to] = keys[i]
  const k = clamp((scroll - start) / Math.max(1, end - start))
  return blendViews(from, to, cut ? Math.round(k) : ease(k))
}
