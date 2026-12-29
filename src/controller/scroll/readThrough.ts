import { createPushReader } from './pushReader'

// While an item is open, the wheel scrolls its write-up, wherever the cursor
// is. Reaching the write-up's end doesn't leave it; a new push from there
// does.

const PUSH_TO_LEAVE = 60

/** Whether anything from the target up to the scroller can scroll that way. */
function hasRoom(target: EventTarget | null, scroller: HTMLElement, down: boolean): boolean {
  let element = target instanceof Element && scroller.contains(target) ? target : scroller
  for (;;) {
    const left = down ? element.scrollHeight - element.clientHeight - element.scrollTop : element.scrollTop
    // A taller content only counts where it scrolls, not where it's clipped.
    if (left > 1 && (element === scroller || /auto|scroll/.test(getComputedStyle(element).overflowY))) return true
    if (element === scroller || !element.parentElement) return false
    element = element.parentElement
  }
}

export function createReadThrough(onLeave: () => void) {
  const pushes = createPushReader()
  let scroller: HTMLElement | null = null
  let fromEdge = false
  let push = 0

  return {
    get scroller() {
      return scroller
    },
    set(next: HTMLElement | null) {
      scroller = next
      fromEdge = false
      push = 0
    },
    /** True when the event is for the page, not the open item. */
    onWheel(event: WheelEvent, deltaY: number): boolean {
      if (!scroller) return true
      const t = performance.now()
      const room = hasRoom(event.target, scroller, deltaY > 0)
      const read = pushes.read(Math.abs(deltaY), t)
      if (read?.fresh) {
        fromEdge = !room
        push = 0
      }
      if (room) {
        const inside = event.target instanceof Node && scroller.contains(event.target)
        if (!inside) {
          event.preventDefault()
          scroller.scrollTop += deltaY
        }
        return false
      }
      event.preventDefault()
      if (!fromEdge) {
        // The end was reached mid-push: what's left of it is glide.
        pushes.spend(t)
        return false
      }
      push += deltaY
      if (Math.abs(push) < PUSH_TO_LEAVE) return false
      this.set(null)
      onLeave()
      return true
    },
  }
}
