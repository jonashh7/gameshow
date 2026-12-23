import { at, back, box, circle, clamp, easeIn, easeOut, emoji, fit, type G, H, hit, label, mix, pulse, ramp, shake, W } from './draw'

/** Tider i jinglen (sekunder), aflæst af lydbilledet. */
const CUE = {
  talk: 1,
  snip: 8.2, // musikken stopper
  stamp: 9.45, // "Kort"
  words: [9.45, 10], // "Kort" · "sagt!"
  end: 10.7,
  beat: 0.5,
}

const CREAM = '#fff3dc'
const INK = '#17111f'
const ORANGE = '#ff6a1a'
const MOUTH = { x: 300, y: 560 }

/** Kort sagt: en mund snakker løs i en endeløs taleboble, til en saks klipper den af. */
export function drawKortSagt(g: G, t: number, title: string) {
  const cut = t >= CUE.snip
  const done = t >= CUE.stamp
  g.save()
  shake(g, t, [CUE.snip, ...CUE.words, CUE.end], 28)
  clock(g, t)
  const fall = easeIn(ramp(t, CUE.snip + 0.08, 0.75))
  if (!done || fall < 1) ribbon(g, t, fall)
  mouth(g, t, cut, done)
  scissors(g, t)
  if (done) stamp(g, t, title)
  if (cut) {
    g.fillStyle = `rgba(255,255,255,${0.8 * hit(t, CUE.snip, 0.25)})`
    g.fillRect(-100, -100, W + 200, H + 200)
  }
  g.restore()
}

/** Hele baggrunden er et ur: den orange flade æder den lyse, og den store viser tikker på hvert slag. */
function clock(g: G, t: number) {
  const done = t >= CUE.stamp
  g.fillStyle = done ? ORANGE : CREAM
  g.fillRect(-100, -100, W + 200, H + 200)
  const beats = t / CUE.beat
  const tick = (Math.floor(beats) + back(clamp((beats % 1) * 5))) / (CUE.stamp / CUE.beat)
  const a = Math.min(1, tick) * Math.PI * 2
  const [cx, cy] = [W / 2, H / 2]
  if (!done) {
    g.fillStyle = ORANGE
    g.beginPath()
    g.moveTo(cx, cy)
    g.arc(cx, cy, 1300, -Math.PI / 2, a - Math.PI / 2)
    g.fill()
  }
  g.fillStyle = done ? '#ff8a3d' : '#17111f22'
  for (let i = 0; i < 60; i++) at(g, cx, cy, 1, (i * Math.PI) / 30 + (done ? t * 0.1 : 0), () => g.fillRect(-(i % 5 ? 5 : 13), -1080, i % 5 ? 10 : 26, i % 5 ? 540 : 580))
  if (done) return
  at(g, cx, cy, 1, a, () => {
    g.fillStyle = INK
    box(g, -13, -1000, 26, 1060, 13)
    g.fill()
  })
  circle(g, cx, cy, 34)
  g.fillStyle = INK
  g.fill()
}

/** Punkt på den lange taleboble: den snor sig frem og tilbage ned over skærmen. */
function path(d: number): [number, number] {
  const row = 1150
  const turn = 330
  const rows = [250, 460, 670, 880]
  const n = Math.min(3, Math.floor(d / (row + turn)))
  const rest = d - n * (row + turn)
  const right = n % 2 === 0
  if (rest <= row) return [right ? 590 + rest : 590 + row - rest, rows[n]]
  const a = ((rest - row) / turn) * Math.PI
  return [(right ? 590 + row : 590) + Math.sin(a) * 105 * (right ? 1 : -1), rows[n] + 105 - Math.cos(a) * 105]
}
const FULL = 4 * 1150 + 3 * 330

function ribbon(g: G, t: number, fall: number) {
  const length = FULL * clamp((t - CUE.talk) / (CUE.snip - CUE.talk - 0.25)) ** 1.15
  if (length < 20) return
  const line = () => {
    g.beginPath()
    for (let d = 0; ; d += 24) {
      const [x, y] = path(Math.min(d, length))
      g.lineTo(x, y + Math.sin(d * 0.012 - t * 9) * 9)
      if (d >= length) break
    }
    g.stroke()
  }
  g.save()
  g.translate(fall * 160, fall * 1250)
  g.translate(W / 2, H / 2)
  g.rotate(fall * 0.3)
  g.translate(-W / 2, -H / 2)
  g.lineCap = g.lineJoin = 'round'
  // Snippen fra munden
  if (t < CUE.snip) {
    g.fillStyle = '#fff'
    g.strokeStyle = INK
    g.lineWidth = 12
    g.beginPath()
    g.moveTo(610, 180)
    g.lineTo(440, 440)
    g.lineTo(700, 320)
    g.fill()
    g.stroke()
  }
  g.strokeStyle = INK
  g.lineWidth = 174
  line()
  g.strokeStyle = '#fff'
  g.lineWidth = 150
  line()
  // Snakken som kruseduller
  g.strokeStyle = '#6d5f80'
  g.lineWidth = 15
  for (let d = 40; d < length - 60; d += 185) {
    g.beginPath()
    for (let i = 0; i <= 12; i++) {
      const [x, y] = path(Math.min(d + i * 10, length))
      g.lineTo(x, y + Math.sin(i * 1.55 + d) * (13 + (d % 17)) + Math.sin(d * 0.012 - t * 9) * 9)
    }
    g.stroke()
  }
  g.restore()
}

function mouth(g: G, t: number, cut: boolean, done: boolean) {
  const gab = cut ? (done ? 0.12 : 0.02) : 0.3 + 0.7 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5 + 1))
  const open = t < CUE.talk ? 0.05 : gab
  const away = easeIn(ramp(t, CUE.stamp - 0.18, 0.3))
  if (away >= 1) return
  at(g, MOUTH.x - away * 800, MOUTH.y, 1 + 0.05 * pulse(t, CUE.beat), Math.sin(t * 7) * (cut ? 0 : 0.06), () => {
    const h = 34 + 150 * open
    g.lineWidth = 16
    g.strokeStyle = INK
    g.lineJoin = 'round'
    // Læber
    g.fillStyle = '#ff2b5e'
    g.beginPath()
    g.moveTo(-230, 0)
    g.bezierCurveTo(-150, -h - 110, -60, -h - 120, 0, -h - 62)
    g.bezierCurveTo(60, -h - 120, 150, -h - 110, 230, 0)
    g.bezierCurveTo(150, h + 130, -150, h + 130, -230, 0)
    g.fill()
    g.stroke()
    // Svælg, tænder og tunge
    g.save()
    g.beginPath()
    g.moveTo(-165, 0)
    g.bezierCurveTo(-90, -h - 20, 90, -h - 20, 165, 0)
    g.bezierCurveTo(90, h + 20, -90, h + 20, -165, 0)
    g.fillStyle = '#4a0820'
    g.fill()
    g.clip()
    g.fillStyle = '#ff7d9c'
    g.beginPath()
    g.ellipse(10, h + 10, 105, 74, 0, 0, 7)
    g.fill()
    g.fillStyle = '#fff'
    box(g, -120, -h - 40, 240, 78, 16)
    g.fill()
    g.restore()
    g.lineWidth = 10
    g.beginPath()
    g.moveTo(-165, 0)
    g.bezierCurveTo(-90, -h - 20, 90, -h - 20, 165, 0)
    g.bezierCurveTo(90, h + 20, -90, h + 20, -165, 0)
    g.stroke()
    // Sveddråber, når den snakker for længe
    if (!cut && t > CUE.snip * 0.5)
      for (let i = 0; i < 3; i++) {
        const k = (t * 1.6 + i / 3) % 1
        at(g, -150 - k * 120, -200 - Math.sin(k * 3) * 90 + i * 40, 1 - k, 0, () => emoji(g, '💦', 110))
      }
  })
}

/** Saksen kommer kørende, klipper og forsvinder. */
function scissors(g: G, t: number) {
  const from = CUE.snip - 1.1
  if (t < from || t > CUE.stamp + 0.1) return
  const k = easeOut(ramp(t, from, 0.85))
  const out = easeIn(ramp(t, CUE.snip + 0.35, 0.5))
  const chew = t < CUE.snip - 0.2 ? 0.34 + 0.16 * Math.sin(t * 24) : mix(0.55, 0.02, ramp(t, CUE.snip - 0.06, 0.06))
  at(g, mix(2350, 640, k) + out * 1900, 330 - out * 200, 1.55, 0, () => {
    for (const side of [1, -1]) {
      g.save()
      g.scale(1, side)
      g.rotate(chew)
      g.lineWidth = 11
      g.strokeStyle = INK
      g.lineJoin = 'round'
      g.fillStyle = '#e8eef7'
      g.beginPath()
      g.moveTo(-10, -26)
      g.lineTo(-330, 0)
      g.lineTo(-10, 22)
      g.closePath()
      g.fill()
      g.stroke()
      g.beginPath()
      g.ellipse(180, 72, 92, 60, 0.35, 0, 7)
      g.lineWidth = 62
      g.stroke()
      g.strokeStyle = '#00b8ff'
      g.lineWidth = 40
      g.stroke()
      g.restore()
    }
    g.fillStyle = INK
    circle(g, 0, 0, 20)
    g.fill()
  })
}

/** Navnet i en kort, kontant taleboble. */
function stamp(g: G, t: number, title: string) {
  const k = ramp(t, CUE.stamp, 0.16)
  const beat = pulse(t, CUE.beat, CUE.stamp)
  const lines = `${title.toUpperCase()}!`.split(' ')
  const size = Math.min(...lines.map((l) => fit(g, l, 1240, 560 / lines.length)))
  at(g, W / 2, 500, mix(4, 1, easeOut(k)) + 0.03 * beat + 0.1 * hit(t, CUE.end), -0.05, () => {
    const spikes = 26
    const shape = (dx: number, dy: number) => {
      g.beginPath()
      for (let i = 0; i < spikes * 2; i++) {
        const a = (i / (spikes * 2)) * Math.PI * 2
        const r = i % 2 ? 0.84 : 1.04 + 0.05 * Math.sin(i * 7 + Math.floor(t * 8))
        g.lineTo(Math.cos(a) * 900 * r + dx, Math.sin(a) * 440 * r + dy)
      }
      g.closePath()
    }
    // Snippen
    g.fillStyle = INK
    g.beginPath()
    g.moveTo(-520, 200)
    g.lineTo(-760, 560)
    g.lineTo(-230, 300)
    g.fill()
    shape(24, 30)
    g.fill()
    shape(0, 0)
    g.fillStyle = '#fff'
    g.fill()
    g.lineWidth = 20
    g.lineJoin = 'round'
    g.strokeStyle = INK
    g.stroke()
    g.fillStyle = '#fff'
    g.beginPath()
    g.moveTo(-500, 190)
    g.lineTo(-720, 505)
    g.lineTo(-250, 285)
    g.fill()
    lines.forEach((text, i) => {
      const from = CUE.words[Math.min(i, 1)]
      if (t < from) return
      const pop = mix(2.2, 1, easeOut(ramp(t, from, 0.16)))
      const y = (i - (lines.length - 1) / 2) * size * 0.98
      at(g, 10, y + 14, pop, 0, () => label(g, text, size, ORANGE, INK, 30))
      at(g, 0, y, pop, 0, () => label(g, text, size, ORANGE, INK, 24))
    })
  })
}
