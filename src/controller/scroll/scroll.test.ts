import { describe, expect, it, vi } from 'vitest'
import { createPushReader } from './pushReader'
import { createReadThrough } from './readThrough'
import { buildTrack, itemAt, lastStop, nearestItem, spanAt } from './track'

const rooms = {
  experience: { y: 1000, step: 400, n: 5 },
  projects: { y: 4000, step: 500, n: 4 },
  cases: { y: 7000, step: 600, n: 4 },
}
const track = buildTrack(rooms, 10000, 10400, 0)

describe('track', () => {
  it('rests on the hero, every item, the whole board and the raised sheet, in order', () => {
    expect(track.stops).toHaveLength(1 + 5 + 4 + 4 + 2)
    expect([...track.stops].sort((a, b) => a - b)).toEqual(track.stops)
    expect(track.gates).toEqual([lastStop(rooms.experience), lastStop(rooms.projects), lastStop(rooms.cases)])
  })

  it('knows which section a position is in, and when it is between two', () => {
    expect(spanAt(track, 0)).toBe(0)
    expect(spanAt(track, 1400)).toBe(1)
    expect(spanAt(track, 3000)).toBe(-1)
    expect(spanAt(track, 10000)).toBe(4)
  })

  it('counts items from the scroll, never past the ends', () => {
    expect(itemAt(rooms.projects, 4500)).toBe(1)
    expect(itemAt(rooms.projects, 0)).toBe(0)
    expect(nearestItem(rooms.projects, 4740)).toBe(1)
    expect(nearestItem(rooms.projects, 9999)).toBe(3)
  })
})

describe('createPushReader', () => {
  /** A swipe's fading glide, one event every 16 ms. */
  const glide = (from: number, start: number, count: number) =>
    Array.from({ length: count }, (_, i) => [from * Math.pow(0.95, i), start + i * 16] as const)

  it('ignores the rest of a glide once its push has been spent', () => {
    const reader = createPushReader()
    expect(reader.read(60, 0)).toEqual({ fresh: true })
    reader.spend(0)
    // Close behind the peak it may still be fingers; after that it's glide.
    const heard = glide(60, 16, 60).map(([size, t]) => reader.read(size, t))
    expect(heard.slice(12).every((push) => push === null)).toBe(true)
  })

  it('hears a second push inside the first one’s glide, because its speed climbs', () => {
    const reader = createPushReader()
    reader.read(60, 0)
    reader.spend(0)
    for (const [size, t] of glide(60, 16, 40)) reader.read(size, t)
    expect(reader.read(50, 41 * 16)).toEqual({ fresh: true })
  })

  it('takes a pause as the end of a push', () => {
    const reader = createPushReader()
    reader.read(60, 0)
    reader.spend(0)
    expect(reader.read(20, 500)).toEqual({ fresh: true })
  })

  it('ignores everything while the page is deaf', () => {
    const reader = createPushReader()
    expect(reader.read(200, 10, 1000)).toBeNull()
  })
})

describe('createReadThrough', () => {
  const scroller = (contentHeight: number) => {
    const element = document.createElement('div')
    Object.defineProperties(element, { scrollHeight: { value: contentHeight }, clientHeight: { value: 100 } })
    return element
  }
  const wheel = (deltaY: number) => new WheelEvent('wheel', { deltaY, cancelable: true })

  it('scrolls the open item from anywhere, and keeps the page still', () => {
    const reading = createReadThrough(vi.fn())
    const element = scroller(500)
    reading.set(element)
    const event = wheel(80)
    expect(reading.onWheel(event, 80)).toBe(false)
    expect(event.defaultPrevented).toBe(true)
    expect(element.scrollTop).toBe(80)
  })

  it('leaves on a push that starts at the end, not on the one that got there', () => {
    const now = vi.spyOn(performance, 'now').mockReturnValue(0)
    const onLeave = vi.fn()
    const reading = createReadThrough(onLeave)
    const element = scroller(150)
    reading.set(element)
    reading.onWheel(wheel(50), 50)
    now.mockReturnValue(16)
    expect(reading.onWheel(wheel(80), 80)).toBe(false)
    expect(onLeave).not.toHaveBeenCalled()

    now.mockReturnValue(900)
    expect(reading.onWheel(wheel(80), 80)).toBe(true)
    expect(onLeave).toHaveBeenCalledOnce()
    now.mockRestore()
  })

  it('stays out of the way when nothing is open', () => {
    expect(createReadThrough(vi.fn()).onWheel(wheel(80), 80)).toBe(true)
  })
})
