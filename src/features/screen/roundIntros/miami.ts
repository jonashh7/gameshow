import { at, clamp, type G, H, sprite, W } from './draw'

/** Miami i solnedgang: himmel, sol og palmer til de introer, der foregår udenfor. */

export const HORIZON = 770

export function paintSky(g: G) {
  const sky = g.createLinearGradient(0, -H / 2, 0, HORIZON - H / 2)
  for (const [stop, color] of [[0, '#2b1165'], [0.35, '#8a1c8c'], [0.65, '#ff3d7f'], [0.88, '#ff8a3d'], [1, '#ffc24d']] as const) sky.addColorStop(stop, color)
  g.fillStyle = sky
  g.fillRect(-W, -H, 2 * W, 2 * H)
}

/** Den klassiske solskive med striber skåret ud forneden. */
export function paintSun(g: G) {
  const r = 370
  const halo = g.createRadialGradient(0, 0, r * 0.9, 0, 0, 470)
  halo.addColorStop(0, '#ffd27a88')
  halo.addColorStop(1, '#ffd27a00')
  g.fillStyle = halo
  g.fillRect(-470, -470, 940, 940)
  const fire = g.createLinearGradient(0, -r, 0, r)
  fire.addColorStop(0, '#fff6b0')
  fire.addColorStop(0.45, '#ffb23d')
  fire.addColorStop(1, '#ff2b7a')
  g.fillStyle = fire
  g.beginPath()
  let top = -r
  for (let i = 0; i < 8; i++) {
    const bottom = i ? top + 62 - i * 6 : -20
    const [a, b] = [Math.asin(clamp(top / r, -1, 1)), Math.asin(clamp(bottom / r, -1, 1))]
    g.moveTo(Math.cos(a) * r, top)
    g.arc(0, 0, r, a, b)
    g.arc(0, 0, r, Math.PI - b, Math.PI - a)
    g.closePath()
    top = bottom + 8 + i * 3
  }
  g.fill()
}

/** Sort palme med roden i 0,0, så den svajer om foden. */
export function palm(g: G) {
  at(g, 78, -550, 1, 0, () =>
    sprite(g, 'palme', [840, 1120], 1, (own) => {
      own.translate(-78, 550)
      paintPalm(own)
    }),
  )
}

function paintPalm(g: G) {
  g.fillStyle = g.strokeStyle = '#1a0630'
  g.lineCap = 'round'
  g.beginPath()
  g.moveTo(-26, 0)
  g.quadraticCurveTo(-10, -420, 66, -800)
  g.lineTo(90, -796)
  g.quadraticCurveTo(34, -420, 30, 0)
  g.fill()
  for (const [dx, dy, droop] of [[-300, -60, 170], [-230, -190, 60], [-60, -230, -10], [130, -220, 10], [270, -130, 90], [290, 10, 190], [-210, 90, 190], [170, 110, 170]]) {
    const [x, y] = [78, -800]
    const [ex, ey] = [x + dx, y + dy + droop]
    const [cx, cy] = [x + dx * 0.55, y + dy - 60]
    g.lineWidth = 9
    g.beginPath()
    g.moveTo(x, y)
    g.quadraticCurveTo(cx, cy, ex, ey)
    g.stroke()
    g.lineWidth = 7
    g.beginPath()
    for (let i = 2; i < 22; i++) {
      const k = i / 22
      const px = (1 - k) ** 2 * x + 2 * k * (1 - k) * cx + k * k * ex
      const py = (1 - k) ** 2 * y + 2 * k * (1 - k) * cy + k * k * ey
      const len = 95 * Math.sin(Math.PI * (0.15 + 0.8 * k))
      g.moveTo(px, py)
      g.lineTo(px + Math.sign(dx) * len * 0.35, py + len)
      g.moveTo(px, py)
      g.lineTo(px + Math.sign(dx) * len * 0.8, py + len * 0.35)
    }
    g.stroke()
  }
}
