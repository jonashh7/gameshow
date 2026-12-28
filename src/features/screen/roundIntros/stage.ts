import { at, back, clamp, CYAN, easeOut, type G, H, hit, mix, PINK, PURPLE, pulse, ramp, RETRO, rnd, TAU, W, YELLOW } from './draw'

/** Rundernes fælles scene i stil med åbningen af showet: nattehimmel, neongitter og rundens navn i lys. */

/** Jinglerne er bygget ens: to takter optakt, navnet på det store slag og to takter mere til slutslaget. */
export const BEAT = 60 / 143.5
export const NAME = 8 * BEAT
export const END = 16 * BEAT
/** Hvor i musikken scenen følger med (sekunder). */
export interface Timing {
  beat: number
  /** Første slag i filen. */
  from: number
  /** Når figuren rykker op og giver plads til navnet. */
  name: number
  /** Når hver af navnets linjer tændes. Står navnet på én linje, tændes dets ord hver for sig. */
  lines: number[]
  /** Det store slag med gnister og lys. */
  drop: number
  /** De sidste slag. */
  ends: number[]
}
const JINGLE: Timing = { beat: BEAT, from: 0, name: NAME, lines: [NAME, NAME + BEAT], drop: NAME, ends: [END] }

/** Så højt oppe står rundens figur, når navnet er fremme. */
const ICON = { x: W / 2, y: 300, scale: 0.62 }

const HORIZON = 620

export function scene(g: G, t: number, title: string, accent: string, figure: () => void, time = JINGLE) {
  const beat = pulse(t - time.from, time.beat)
  const end = Math.max(...time.ends.map((at) => hit(t, at, 0.4)))
  g.save()
  const quake = Math.max(hit(t, time.drop, 0.4), 0.6 * end)
  g.translate(Math.sin(t * 91) * 20 * quake, Math.cos(t * 77) * 14 * quake)
  sky(g, t, beat, accent, time.beat)

  // Figuren fylder skærmen i optakten og rykker op over navnet på slaget.
  const k = back(ramp(t, time.name, 0.35))
  at(g, ICON.x, mix(H / 2 - 20, ICON.y, k), mix(1, ICON.scale, k) * (1 + 0.025 * beat), 0, figure)

  ring(g, t - time.drop, accent)
  name(g, t, title, beat, time)
  sparks(g, t - time.drop)
  const light = 0.7 * hit(t, time.drop, 0.4) + 0.3 * end
  if (light > 0.01) {
    g.fillStyle = `rgba(255,255,255,${light})`
    g.fillRect(-100, -100, W + 200, H + 200)
  }
  g.restore()
  // Tænder op fra sort
  if (t < 0.25) {
    g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, t) / 0.25})`
    g.fillRect(0, 0, W, H)
  }
}

function sky(g: G, t: number, beat: number, accent: string, seconds: number) {
  const night = g.createLinearGradient(0, 0, 0, HORIZON)
  night.addColorStop(0, '#0b0420')
  night.addColorStop(1, '#4a0f6e')
  g.fillStyle = night
  g.fillRect(-100, -100, W + 200, HORIZON + 100)
  g.fillStyle = '#fff'
  for (let i = 0; i < 90; i++) {
    g.globalAlpha = 0.25 + 0.5 * Math.abs(Math.sin(t * 1.5 + i))
    g.fillRect(rnd(i) * W, rnd(i + 100) * (HORIZON - 60), 3, 3)
  }
  g.globalAlpha = 1
  // Skær i rundens farve bag figuren
  const glow = g.createRadialGradient(W / 2, 430, 40, W / 2, 430, 900)
  glow.addColorStop(0, accent)
  glow.addColorStop(1, 'transparent')
  g.globalAlpha = 0.2 + 0.16 * beat
  g.fillStyle = glow
  g.fillRect(-100, -100, W + 200, H + 200)
  g.globalAlpha = 1

  g.fillStyle = '#12051f'
  g.fillRect(-100, HORIZON, W + 200, H)
  g.strokeStyle = PINK
  g.lineWidth = 3
  g.globalAlpha = 0.55 + 0.35 * beat
  g.beginPath()
  for (let i = -16; i <= 16; i++) {
    g.moveTo(W / 2 + i * 70, HORIZON)
    g.lineTo(W / 2 + i * 420, H + 60)
  }
  for (let i = 0; i < 12; i++) {
    const y = HORIZON + 520 * ((i + ((t / seconds / 2) % 1)) / 12) ** 2.2
    g.moveTo(-100, y)
    g.lineTo(W + 100, y)
  }
  g.stroke()
  g.globalAlpha = 1
  g.fillStyle = PINK
  g.fillRect(-100, HORIZON - 3, W + 200, 6)
}

/** Lysring, der breder sig fra slaget. */
export function ring(g: G, s: number, color: string) {
  for (const delay of [0, 0.12]) {
    const k = clamp((s - delay) / 0.8)
    if (k <= 0 || k >= 1) continue
    g.globalAlpha = 1 - k
    g.strokeStyle = color
    g.lineWidth = 26 * (1 - k) + 2
    g.beginPath()
    g.arc(W / 2, H / 2, 1300 * easeOut(k), 0, TAU)
    g.stroke()
  }
  g.globalAlpha = 1
}

const SPARKS = [PINK, CYAN, YELLOW, PURPLE, '#fff']

export function sparks(g: G, s: number) {
  if (s < 0 || s > 3.5) return
  for (let i = 0; i < 80; i++) {
    const a = rnd(i) * TAU
    const far = ((400 + rnd(i + 300) * 1300) * (1 - Math.exp(-s * 2.4))) / 1.6
    at(g, W / 2 + Math.cos(a) * far, 520 + Math.sin(a) * far * 0.7 + 130 * s * s, [1, Math.cos(s * 8 + i)], a + s * 3, () => {
      g.globalAlpha = clamp(3.5 - s)
      g.fillStyle = SPARKS[i % SPARKS.length]
      g.fillRect(-12, -5, 24, 10)
    })
  }
  g.globalAlpha = 1
}

const made = new Map<string, HTMLCanvasElement>()

/** Navnet som neonskilt. Gløden er dyr at tegne, så hver linje tegnes én gang og genbruges. */
function sign(text: string, size: number, color: string) {
  const key = `${text}|${size}|${color}|${document.fonts.check(RETRO(100))}`
  const ready = made.get(key)
  if (ready) return ready
  const c = document.createElement('canvas')
  c.width = W
  c.height = size * 2
  const g = c.getContext('2d')!
  g.font = RETRO(size)
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.lineJoin = 'round'
  g.shadowColor = color
  g.strokeStyle = color
  for (const blur of [90, 45, 18]) {
    g.shadowBlur = blur
    g.lineWidth = size * 0.07
    g.strokeText(text, W / 2, size)
  }
  g.shadowBlur = 0
  g.fillStyle = '#fff'
  g.fillText(text, W / 2, size)
  made.set(key, c)
  return c
}

function widthOf(g: G, text: string) {
  g.font = RETRO(100)
  return g.measureText(text).width / 100
}

/** Navnets skilte med størrelse, farve og plads. */
function layout(g: G, title: string, time: Timing) {
  const words = title.toUpperCase().split(' ')
  const last = words[words.length - 1]
  const lines = title.length > 10 && words.length > 1 ? [words.slice(0, -1).join(' '), last] : [title.toUpperCase()]
  const size = Math.round(Math.min(lines.length > 1 ? 200 : 250, ...lines.map((l) => 1660 / widthOf(g, l))))
  if (lines.length > 1) return { size, signs: lines.map((text, i) => ({ text, color: i ? PINK : CYAN, x: 0, y: 660 + i * size * 1.22 })) }
  // Én linje: hvert ord sit eget skilt, hvis de skal tændes hver for sig
  const parts = words.length === time.lines.length ? words : lines
  let left = -widthOf(g, lines[0]) / 2
  return {
    size,
    signs: parts.map((text) => {
      const x = (left + widthOf(g, text) / 2) * size
      left += widthOf(g, `${text} `)
      return { text, color: PINK, x, y: 770 }
    }),
  }
}

function name(g: G, t: number, title: string, beat: number, time: Timing) {
  if (t < time.lines[0] && !document.fonts.check(RETRO(100))) return
  const { size, signs } = layout(g, title, time)
  const thump = Math.max(...time.ends.map((at) => hit(t, at)), time.drop > time.name ? hit(t, time.drop) : 0)
  signs.forEach(({ text, color, x, y }, i) => {
    const image = sign(text, size, color) // gøres klar allerede i optakten, så billedet ikke hakker, når navnet lander
    const from = time.lines[i]
    if (t < from) return
    const k = ramp(t, from, 0.2)
    // Skiltet blinker et øjeblik, som når neon tændes.
    g.globalAlpha = t - from < 0.45 && Math.floor((t - from) * 22) % 3 === 1 ? 0.35 : 1
    const bounce = 0.015 * beat + 0.08 * thump
    at(g, W / 2 + x * (1 + bounce), y, mix(2.4, 1, easeOut(k)) + bounce, 0, () => g.drawImage(image, -W / 2, -size))
    g.globalAlpha = 1
  })
}
