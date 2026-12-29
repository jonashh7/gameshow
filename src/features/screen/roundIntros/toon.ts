import { type G, TAU } from './draw'

/** Tegneseriestreg: flader i klare farver med en tyk, mørk kant. */

export const INK = '#1a0630'

/** Streg med sort kant, som i en tegneserie. */
export function limb(g: G, color: string, width: number, points: number[], edge = 9) {
  g.lineCap = g.lineJoin = 'round'
  for (const [c, w] of [[INK, width + edge * 2], [color, width]] as const) {
    g.strokeStyle = c
    g.lineWidth = w
    g.beginPath()
    g.moveTo(points[0], points[1])
    if (points.length === 6) g.quadraticCurveTo(points[2], points[3], points[4], points[5])
    else for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
    g.stroke()
  }
}

export function shape(g: G, color: string, path: () => void, edge = 9) {
  g.beginPath()
  path()
  g.closePath()
  g.fillStyle = color
  g.fill()
  g.strokeStyle = INK
  g.lineWidth = edge
  g.lineJoin = 'round'
  const cap = g.lineCap
  g.lineCap = 'butt' // runde ender giver en prik i hjørnet af rect og roundRect
  g.stroke()
  g.lineCap = cap
}

export function star(g: G, x: number, y: number, r: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const d = i % 2 ? r * 0.18 : i % 4 ? r * 0.5 : r
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d)
  }
  g.fill()
}
