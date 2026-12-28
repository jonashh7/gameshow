/**
 * Overgangen til et nyt spørgsmål i finalen. Den bliver vildere for hvert spørgsmål. Tegnes på et lærred, så det ikke hakker.
 * Den må hverken røbe spørgsmål eller svar, så her er kun lys, lyn og ild.
 */
export const W = 1920
export const H = 1080
const CX = W / 2
const CY = 430

type Level = { sky: [string, string]; colors: string[]; streaks: number; speed: number; rays: number; bolts: number; flames: number }
export const LEVELS: Level[] = [
  { sky: ['#24104a', '#07030d'], colors: ['#00f0ff', '#a855f7'], streaks: 50, speed: 0.12, rays: 0, bolts: 0, flames: 0 },
  { sky: ['#4a1470', '#0b0418'], colors: ['#ff2bd6', '#00f0ff', '#a855f7'], streaks: 110, speed: 0.26, rays: 0.1, bolts: 0, flames: 0 },
  { sky: ['#7a1268', '#14041c'], colors: ['#ff2bd6', '#ffe14d', '#00f0ff'], streaks: 180, speed: 0.45, rays: 0.16, bolts: 3, flames: 0 },
  { sky: ['#96201c', '#1c0408'], colors: ['#ff8a3d', '#ffe14d', '#ff2b4d'], streaks: 260, speed: 0.75, rays: 0.24, bolts: 5, flames: 0.6 },
  { sky: ['#d63a10', '#2a0408'], colors: ['#ffffff', '#ffe14d', '#ff2bd6', '#00f0ff', '#39ff88'], streaks: 380, speed: 1.15, rays: 0.34, bolts: 9, flames: 1 },
]

/** Et fast "tilfældigt" tal mellem 0 og 1. */
const rnd = (n: number) => {
  const x = Math.sin(n * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}

/** Ildkuglen tegnes én gang og genbruges, for en farveovergang pr. flamme ville være dyr. */
let ember: HTMLCanvasElement | null = null
function emberSprite() {
  if (ember) return ember
  ember = document.createElement('canvas')
  ember.width = ember.height = 128
  const g = ember.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,225,120,0.9)')
  grad.addColorStop(0.35, 'rgba(255,120,30,0.55)')
  grad.addColorStop(1, 'rgba(200,20,20,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  return ember
}

/** `t` er sekunder, og `beat` er sekunder siden slaget, hvor nummeret lander (negativt før). */
export function drawChaos(g: CanvasRenderingContext2D, level: number, t: number, beat: number) {
  const l = LEVELS[level]
  const pulse = beat < 0 ? 0 : Math.exp(-beat * 3)
  g.globalCompositeOperation = 'source-over'
  g.globalAlpha = 1
  const sky = g.createRadialGradient(CX, CY, 40, CX, CY, 1150)
  sky.addColorStop(0, l.sky[0])
  sky.addColorStop(1, l.sky[1])
  g.fillStyle = sky
  g.fillRect(0, 0, W, H)
  g.globalCompositeOperation = 'lighter'

  // Lysstråler, der drejer rundt
  if (l.rays > 0) {
    const n = 10 + level * 2
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + t * (0.08 + level * 0.09) * (i % 2 ? 1 : 0.8)
      const w = (Math.PI / n) * 0.55
      g.globalAlpha = l.rays * (0.6 + pulse * 0.6)
      g.fillStyle = l.colors[i % l.colors.length]
      g.beginPath()
      g.moveTo(CX, CY)
      g.lineTo(CX + Math.cos(a - w) * 1500, CY + Math.sin(a - w) * 1500)
      g.lineTo(CX + Math.cos(a + w) * 1500, CY + Math.sin(a + w) * 1500)
      g.fill()
    }
  }

  // Streger, der farer ud mod publikum
  g.lineCap = 'round'
  for (let i = 0; i < l.streaks; i++) {
    const a = rnd(i) * Math.PI * 2
    const life = (rnd(i + 500) + t * l.speed * (0.6 + rnd(i + 900) * 0.8)) % 1
    const r = 170 + life * life * 1200
    const len = 8 + life * (50 + level * 75)
    g.globalAlpha = Math.min(1, life * 3) * 0.75
    g.strokeStyle = l.colors[i % l.colors.length]
    g.lineWidth = 2 + life * (2 + level)
    g.beginPath()
    g.moveTo(CX + Math.cos(a) * r, CY + Math.sin(a) * r)
    g.lineTo(CX + Math.cos(a) * (r + len), CY + Math.sin(a) * (r + len))
    g.stroke()
  }

  // Chokbølgen, når nummeret lander
  for (let i = 0; i <= Math.min(level, 3); i++) {
    const age = beat - i * 0.09
    if (age < 0 || age > 1) continue
    g.globalAlpha = (1 - age) * (0.35 + level * 0.12)
    g.strokeStyle = l.colors[i % l.colors.length]
    g.lineWidth = 6 + level * 5
    g.beginPath()
    g.arc(CX, CY, 250 + age * (500 + level * 220), 0, Math.PI * 2)
    g.stroke()
  }

  // Lyn, der springer til et nyt sted flere gange i sekundet
  for (let i = 0; i < l.bolts; i++) {
    const seed = Math.floor(t * 5 + i * 0.37) * 31 + i * 7
    const fade = 1 - ((t * 5 + i * 0.37) % 1)
    if (rnd(seed) > 0.4 + level * 0.12) continue
    const a = rnd(seed + 1) * Math.PI * 2
    g.beginPath()
    for (let k = 0; k <= 9; k++) {
      const r = 260 + k * 95
      const off = k === 0 ? 0 : (rnd(seed + 10 + k) - 0.5) * 150
      g.lineTo(CX + Math.cos(a) * r - Math.sin(a) * off, CY + Math.sin(a) * r + Math.cos(a) * off)
    }
    g.lineJoin = 'round'
    for (const [width, alpha, color] of [[26, 0.22, '#00f0ff'], [6, 0.95, '#ffffff']] as const) {
      g.lineWidth = width
      g.globalAlpha = alpha * fade
      g.strokeStyle = color
      g.stroke()
    }
  }

  // Ild nedefra, og ved det sidste spørgsmål også op ad siderne
  if (l.flames > 0) {
    const n = Math.round(150 * l.flames)
    const rise = 330 + l.flames * 330
    for (let i = 0; i < n; i++) {
      const life = (rnd(i + 40) + t * (0.55 + rnd(i + 80) * 0.6)) % 1
      const x = rnd(i + 120) * W
      const edge = level >= 4 ? 0.55 + 0.75 * (Math.abs(x - CX) / CX) ** 2 : 0.8
      const size = (150 + rnd(i + 160) * 170) * (1 - life * 0.7)
      g.globalAlpha = Math.sin(life * Math.PI) * 0.75
      g.drawImage(emberSprite(), x + Math.sin(t * 3 + i) * 34 * life - size / 2, H + 30 - life * rise * edge - size / 2, size, size * 1.35)
    }
  }

  // Gnister med tyngdekraft, slynget ud fra midten
  if (level >= 3) {
    const n = level >= 4 ? 130 : 45
    for (let i = 0; i < n; i++) {
      const life = (rnd(i + 200) + t * 0.5) % 1
      const a = rnd(i + 240) * Math.PI * 2
      const v = 500 + rnd(i + 280) * 900
      g.globalAlpha = 1 - life
      g.fillStyle = l.colors[i % l.colors.length]
      const s = 6 + rnd(i + 320) * 12
      g.fillRect(CX + Math.cos(a) * v * life, CY + Math.sin(a) * v * life + 700 * life * life, s, s)
    }
  }
  g.globalCompositeOperation = 'source-over'
  g.globalAlpha = 1
}
