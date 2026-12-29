import { clamp, ease } from '../lib/math'

/** A pinned section: where it starts, how far apart its items are, and how
 *  many it has. All in page pixels. */
export type Room = { y: number; step: number; n: number }

export type RoomId = 'experience' | 'projects' | 'cases'

export const roomIds: readonly RoomId[] = ['experience', 'projects', 'cases']

/** Where the page's scroll can rest. */
export type Track = {
  rooms: Record<RoomId, Room>
  /** The whole-board view. */
  end: number
  /** The footer sheet fully up, past the end. */
  cover: number
  /** Extra room after a section's last item, on touch screens. */
  dwell: number
  /** Every resting place, in order. */
  stops: readonly number[]
  /** Where each section is left from: its last item. */
  gates: readonly number[]
  /** Each section's first and last resting place: hero, the three sections,
   *  the whole board. Scrolling between two spans is a threshold. */
  spans: readonly (readonly [number, number])[]
}

export const lastStop = (room: Room) => room.y + room.step * (room.n - 1)

export function buildTrack(rooms: Record<RoomId, Room>, end: number, cover: number, dwell: number): Track {
  const inOrder = roomIds.map((id) => rooms[id])
  const items = (room: Room) => Array.from({ length: room.n }, (_, i) => room.y + i * room.step)
  return {
    rooms,
    end,
    cover,
    dwell,
    stops: [0, ...inOrder.flatMap(items), end, cover],
    gates: inOrder.map(lastStop),
    spans: [[0, 0], ...inOrder.map((room) => [room.y, lastStop(room)] as const), [end, end]],
  }
}

/** Which span a scroll position rests in, or -1 between two. */
export const spanAt = (track: Track, y: number) => track.spans.findIndex(([from, to]) => y >= from - 3 && y <= to + 3)

/** A scroll position as an item number, resting on each like a detent. */
export function itemAt(room: Room, y: number) {
  const position = clamp((y - room.y) / room.step, 0, room.n - 1)
  const whole = Math.floor(position)
  return whole + ease(position - whole)
}

/** The item a scroll position is nearest to. */
export const nearestItem = (room: Room, y: number) => clamp(Math.round((y - room.y) / room.step), 0, room.n - 1)
