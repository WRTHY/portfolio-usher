import { fragmentShader, uniformNames, vertexShader } from './shader'
import type { View } from './geometry'

export type BoardState = {
  view: View
  lamp: { x: number; y: number }
  glow: number
  flash: number
  /** Left wheel's angle and ring start, right wheel's, then the crossfader. */
  dials: readonly number[]
  blades: readonly [number, number]
  levels: readonly [number, number]
  volumes: readonly [number, number]
  /** Six knob angles: the left channel's three, then the right's. */
  knobs: readonly number[]
}

export type Board = {
  resize: () => void
  /** Draws with fewer pixels, for a computer that can't keep up: 1 is full. */
  setScale: (scale: number) => void
  draw: (state: BoardState) => void
}

const MAX_DENSITY = 1.5
const BLANK: Board = { resize: () => {}, setScale: () => {}, draw: () => {} }

function compile(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type)
  if (!shader) return null
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(shader))
  return shader
}

/** Draws the controller into a canvas. Without WebGL it draws nothing, and
 *  the canvas's own CSS background shows instead. */
export function createBoard(canvas: HTMLCanvasElement): Board {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' })
  const program = gl?.createProgram()
  const vertex = gl && compile(gl, gl.VERTEX_SHADER, vertexShader)
  const fragment = gl && compile(gl, gl.FRAGMENT_SHADER, fragmentShader)
  if (!gl || !program || !vertex || !fragment) return BLANK

  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return BLANK

  // One triangle that covers the canvas.
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const corner = gl.getAttribLocation(program, 'p')
  gl.enableVertexAttribArray(corner)
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0)

  const at = Object.fromEntries(
    uniformNames.map((name) => [name, gl.getUniformLocation(program, name)]),
  ) as Record<(typeof uniformNames)[number], WebGLUniformLocation | null>

  let scale = 1
  const resize = () => {
    const density = Math.min(window.devicePixelRatio || 1, MAX_DENSITY) * scale
    canvas.width = Math.round(canvas.clientWidth * density)
    canvas.height = Math.round(canvas.clientHeight * density)
    gl.viewport(0, 0, canvas.width, canvas.height)
  }

  return {
    resize,
    setScale(next) {
      scale = next
      resize()
    },
    draw({ view, lamp, glow, flash, dials, blades, levels, volumes, knobs }) {
      const { shade } = view
      const short = Math.min(canvas.width, canvas.height)
      gl.uniform2f(at.uSize, canvas.width, canvas.height)
      gl.uniform2f(at.uEye, view.x, view.y)
      gl.uniform1f(at.uZoom, (view.half * 2 * short) / canvas.width)
      gl.uniform4f(at.uShade, shade.x, shade.y, shade.offset, shade.amount)
      gl.uniform2f(at.uLamp, lamp.x, lamp.y)
      gl.uniform1f(at.uGlow, glow)
      gl.uniform1f(at.uFlash, flash)
      gl.uniform4f(at.uDials, dials[0], dials[1], dials[2], dials[3])
      gl.uniform1f(at.uFader, dials[4])
      gl.uniform2f(at.uBlades, blades[0], blades[1])
      gl.uniform2f(at.uLevels, levels[0], levels[1])
      gl.uniform2f(at.uVolumes, volumes[0], volumes[1])
      gl.uniform3f(at.uKnobsLeft, knobs[0], knobs[1], knobs[2])
      gl.uniform3f(at.uKnobsRight, knobs[3], knobs[4], knobs[5])
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    },
  }
}
