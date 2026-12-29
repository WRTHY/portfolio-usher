// Tells a deliberate push on a wheel or trackpad from the fading glide a
// trackpad keeps sending after the fingers lift. Once a push has done its
// job, call spend(): the rest of that glide is then ignored, until the speed
// climbs again (a new push) or a pause ends the gesture.

const SAME_GESTURE = 160
const JUST_ACTED = 250

export type Push = { fresh: boolean }

export function createPushReader() {
  let last = -Infinity
  let acted = -Infinity
  let peak = 0
  let low = 0
  let spent = false

  return {
    /** When the last wheel event came, in ms. */
    get last() {
      return last
    },
    /** Notes a wheel event that something else dealt with. */
    touch(t: number) {
      last = t
    },
    spend(t: number, size?: number) {
      spent = true
      acted = t
      if (size !== undefined) peak = low = size
    },
    /** Reads one wheel event. Null means it's leftover glide, or came while
     *  the page wasn't listening. `lockedUntil` holds back only a spent
     *  push: a fresh one is kept, to act once the lock ends. */
    read(size: number, t: number, deafUntil = 0, lockedUntil = 0): Push | null {
      const same = t - last < SAME_GESTURE
      last = t
      let fresh = !same
      if (t - acted < JUST_ACTED) low = size
      else {
        if (same && spent && size > low * 1.5 + 6) fresh = true
        low = Math.min(low, size)
      }
      if (fresh) {
        peak = low = size
        spent = false
      } else peak = Math.max(peak, size)
      if (t < deafUntil) {
        spent = true
        return null
      }
      if (spent && (size < peak * 0.6 || t < lockedUntil)) return null
      return { fresh }
    },
  }
}

export type PushReader = ReturnType<typeof createPushReader>
