import { clamp } from '../lib/math'

export type CardPose = { shift: number; turn: number; scale: number; nearness: number; opacity: number; layer: number }

/** How a song card sits, `distance` cards from the front (negative: left).
 *  The front one faces you; the rest tuck behind it, turned and dimmed. */
export function cardPose(distance: number, wide = true): CardPose {
  const far = Math.abs(distance)
  const near = Math.min(far, 1)
  const beyond = Math.max(far - 1, 0)
  const side = Math.sign(distance)
  return {
    shift: side * (near * (wide ? 0.66 : 0.8) + beyond * 0.36) * 100,
    turn: -side * near * 16,
    scale: 1 - 0.17 * near - 0.1 * beyond,
    nearness: 1 - near,
    opacity: clamp(3.1 - far),
    layer: 10 - Math.round(far * 2),
  }
}

export function poseCard(card: HTMLElement, distance: number, wide: boolean, flat: boolean) {
  const { shift, turn, scale, nearness, opacity, layer } = cardPose(distance, wide)
  card.style.transform = `translateX(${shift}%) perspective(1200px) rotateY(${flat ? 0 : turn}deg) scale(${scale})`
  card.style.setProperty('--near', String(nearness))
  card.style.zIndex = String(layer)
  card.style.filter = `brightness(${0.5 + 0.5 * nearness})`
  card.style.opacity = String(opacity)
}
