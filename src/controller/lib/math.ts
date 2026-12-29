export const clamp = (value: number, min = 0, max = 1) => Math.min(max, Math.max(min, value))

/** Smoothstep: gentle at both ends. */
export const ease = (x: number) => x * x * (3 - 2 * x)

/** The shortest way round from one angle to another, in radians. */
export const turnBetween = (from: number, to: number) => {
  const turn = to - from
  return turn - Math.PI * 2 * Math.round(turn / (Math.PI * 2))
}
