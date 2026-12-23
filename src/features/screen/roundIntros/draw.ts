/** Små hjælpere til rundernes tegnede introer. Alt tegnes ud fra tiden i jinglen, så billede og lyd altid følges. */

export const W = 1920
export const H = 1080
export type G = CanvasRenderingContext2D

const TAU = Math.PI * 2

export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x))
export const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** 0 → 1 fra `at` og `seconds` frem. */
export const ramp = (t: number, at: number, seconds: number) => clamp((t - at) / seconds)
export const easeOut = (k: number) => 1 - (1 - k) ** 3
export const easeIn = (k: number) => k ** 3
export const easeInOut = (k: number) => k * k * (3 - 2 * k)
/** Skyder lidt over målet og falder på plads. */
export const back = (k: number) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2
/** 1 lige på slaget og hurtigt ned mod 0. */
export const hit = (t: number, at: number, seconds = 0.35) => (t < at ? 0 : Math.exp((-(t - at) / seconds) * 3))
/** Puls på hvert slag. */
export const pulse = (t: number, beat: number, from = 0) => (t < from ? 0 : Math.exp((-((t - from) % beat) / beat) * 4))
/** Fast "tilfældigt" tal 0-1, så hvert billede bliver ens hver gang. */
export const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}

/** Tegner i et flyttet, drejet og skaleret koordinatsystem. */
export function at(g: G, x: number, y: number, scale: number | [number, number], angle: number, paint: () => void) {
  const [sx, sy] = typeof scale === 'number' ? [scale, scale] : scale
  if (sx === 0 || sy === 0) return
  g.save()
  g.translate(x, y)
  g.rotate(angle)
  g.scale(sx, sy)
  paint()
  g.restore()
}

export function circle(g: G, x: number, y: number, r: number) {
  g.beginPath()
  g.arc(x, y, Math.max(0, r), 0, TAU)
}

export function box(g: G, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath()
  g.roundRect(x, y, w, h, r)
}

export function emoji(g: G, char: string, size: number) {
  g.font = `${size}px "Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillStyle = '#000'
  g.fillText(char, 0, size * 0.05)
}

export const RETRO = (size: number) => `900 ${size}px Orbitron, system-ui, sans-serif`

/** Største skriftstørrelse, hvor teksten kan være på `width`. */
export function fit(g: G, text: string, width: number, max: number) {
  g.font = RETRO(100)
  return Math.min(max, (width / Math.max(1, g.measureText(text).width)) * 100)
}

/** Tekst med tyk kant, centreret i (0,0). */
export function label(g: G, text: string, size: number, fill: string | CanvasGradient, edge: string, edgeWidth: number) {
  g.font = RETRO(size)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.lineWidth = edgeWidth
  g.strokeStyle = edge
  g.strokeText(text, 0, 0)
  g.fillStyle = fill
  g.fillText(text, 0, 0)
}

/** Solstråler ud fra et punkt. */
export function rays(g: G, x: number, y: number, count: number, angle: number, color: string) {
  g.fillStyle = color
  g.beginPath()
  for (let i = 0; i < count; i++) {
    const a = angle + (i / count) * TAU
    g.moveTo(x, y)
    g.lineTo(x + Math.cos(a) * 2300, y + Math.sin(a) * 2300)
    g.lineTo(x + Math.cos(a + Math.PI / count) * 2300, y + Math.sin(a + Math.PI / count) * 2300)
  }
  g.fill()
}

export function flash(g: G, amount: number, color = '255,255,255') {
  if (amount < 0.01) return
  g.fillStyle = `rgba(${color},${clamp(amount)})`
  g.fillRect(-100, -100, W + 200, H + 200)
}

/** Konfetti, der skydes ud fra et punkt og daler ned. */
export function confetti(g: G, t: number, from: number, x: number, y: number, colors: string[], count = 130) {
  const s = t - from
  if (s < 0 || s > 5) return
  for (let i = 0; i < count; i++) {
    const a = rnd(i) * TAU
    const speed = 500 + rnd(i + 500) * 1300
    const far = (1 - Math.exp(-s * 2.2)) / 2.2
    const px = x + Math.cos(a) * speed * far
    const py = y + Math.sin(a) * speed * far - 300 * far + 210 * s * s
    if (py > H + 40) continue
    at(g, px, py, [1, Math.cos(s * 9 + i)], rnd(i + 90) * TAU + s * 3, () => {
      g.fillStyle = colors[i % colors.length]
      g.fillRect(-13, -7, 26, 14)
    })
  }
}

/** Rystelse af hele billedet lige efter hvert slag. */
export function shake(g: G, t: number, hits: readonly number[], size = 26) {
  const k = Math.max(0, ...hits.map((h) => hit(t, h, 0.4)))
  if (k > 0.02) g.translate(Math.sin(t * 91) * size * k, Math.cos(t * 77) * size * 0.7 * k)
}
