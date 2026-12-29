// Watches how long frames take, and says when the board should be drawn
// coarser to keep up: on a computer without a graphics card every pixel of
// it is worked out by the processor. The scroll feels broken at a few frames
// a second, and a slightly softer board doesn't.

/** Slower than this (in ms) and a frame counts against the drawing. */
const SLOW = 40
const TARGET = 24
/** This many slow frames in a row before anything changes, so one stall
 *  (a tab coming back, an image decoding) doesn't. */
const PATIENCE = 4
export const COARSEST = 0.2

export function createFrameGovernor() {
  let slow = 0
  let total = 0
  let scale = 1

  return {
    /** Takes a frame's length in ms. Returns the new scale for the board's
     *  density when it should change, and null when it shouldn't. */
    frame(ms: number): number | null {
      if (ms < SLOW || scale <= COARSEST) {
        slow = total = 0
        return null
      }
      slow++
      total += ms
      if (slow < PATIENCE) return null
      // The time goes with the number of pixels: the square of the density.
      scale = Math.max(COARSEST, scale * Math.min(0.8, Math.sqrt(TARGET / (total / slow))))
      slow = total = 0
      return scale
    },
  }
}
