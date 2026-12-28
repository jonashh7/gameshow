/** Små hjælpere til rundernes tegnede introer. Alt tegnes ud fra tiden i jinglen, så billede og musik altid følges. */

export const W = 1920
export const H = 1080
export type G = CanvasRenderingContext2D

export const TAU = Math.PI * 2
export const PINK = '#ff2bd6'
export const CYAN = '#00f0ff'
export const YELLOW = '#ffe14d'
export const PURPLE = '#a855f7'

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
export const pulse = (t: number, beat: number) => (t < 0 ? 0 : Math.exp((-(t % beat) / beat) * 4))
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

/** Neonrør: samme streg i flere lag i stedet for sløring, som er tung at tegne. `light` 0-1 tænder røret. */
export function neon(g: G, color: string, width: number, light: number, path: () => void) {
  g.save()
  g.lineCap = g.lineJoin = 'round'
  const strength = g.globalAlpha
  g.beginPath()
  path()
  g.strokeStyle = color
  for (const [w, a] of [[5.5, 0.07], [3.6, 0.12], [2.2, 0.22], [1, 0.25 + 0.75 * light]]) {
    g.globalAlpha = strength * (w === 1 ? a : a * light)
    g.lineWidth = width * w
    g.stroke()
  }
  g.globalAlpha = strength * light
  g.strokeStyle = '#fff'
  g.lineWidth = width * 0.38
  g.stroke()
  g.restore()
}

const sprites = new Map<string, HTMLCanvasElement>()

/** Tegner en figur på `size` (kvadrat eller [bredde, højde]) én gang (`sharp` gange så skarpt) og viser den med midten i 0,0, så introen kører jævnt. */
export function sprite(g: G, key: string, size: number | [number, number], sharp: number, paint: (g: G) => void) {
  const [w, h] = typeof size === 'number' ? [size, size] : size
  let c = sprites.get(key)
  if (!c) {
    c = document.createElement('canvas')
    c.width = w * sharp
    c.height = h * sharp
    const own = c.getContext('2d')!
    own.scale(sharp, sharp)
    own.translate(w / 2, h / 2)
    paint(own)
    sprites.set(key, c)
  }
  g.drawImage(c, -w / 2, -h / 2, w, h)
}

export const RETRO = (size: number) => `900 ${size}px Orbitron, system-ui, sans-serif`
