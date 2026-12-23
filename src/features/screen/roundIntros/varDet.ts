import { at, back, box, circle, clamp, confetti, easeIn, easeOut, emoji, fit, flash, type G, H, hit, label, mix, pulse, ramp, RETRO, rnd, shake, W } from './draw'

/** Tider i jinglen (sekunder), aflæst af lydbilledet. */
const CUE = {
  drop: 5.1,
  words: [5.1, 5.65, 6.65], // "Var det" · "tyve" · "seksogtyve"
  end: 8.45,
  beat: 0.5,
}

const THINGS = ['⚽', '👑', '🚀', '🏆', '🎤', '🌋', '🎬', '🥇', '🤖', '🐋', '🎸', '🏰', '🚴', '💍', '🛸', '🍾']

/** Var det 2026?: en tidsrejse gennem årets hændelser, der ender i et brag mellem ja og nej. */
export function drawVarDet(g: G, t: number, title: string) {
  if (t < CUE.drop) tunnel(g, t)
  else duel(g, t, title)
  flash(g, hit(t, CUE.drop, 0.8) + 0.5 * hit(t, CUE.end, 0.5))
}

function tunnel(g: G, t: number) {
  g.fillStyle = '#05010f'
  g.fillRect(0, 0, W, H)
  const k = t / CUE.drop
  const trip = t * 3 + 16 * k ** 3 // farten stiger hele vejen
  const cx = W / 2 + Math.sin(t * 1.3) * 90
  const cy = H / 2 + Math.cos(t * 1.7) * 60
  const depth = 22
  for (let i = depth; i > 0; i--) {
    const z = i - (trip % 1)
    if (z < 0.25) continue
    const id = i + Math.floor(trip)
    at(g, mix(cx, W / 2, 1 / z), mix(cy, H / 2, 1 / z), 1 / z, id * 0.14 + t * 0.35, () => {
      const r = 1250
      g.strokeStyle = `hsl(${(id * 23) % 360} 100% ${mix(65, 25, z / depth)}%)`
      g.lineWidth = 46
      g.beginPath()
      for (let n = 0; n < 8; n++) g.lineTo(Math.cos((n * Math.PI) / 4) * r, Math.sin((n * Math.PI) / 4) * r)
      g.closePath()
      if (id % 2 === 0) {
        g.fillStyle = `hsla(${(id * 23) % 360} 100% 50% / 0.13)`
        g.fill()
      }
      g.stroke()
    })
  }
  // Lysstriber
  for (let i = 0; i < 70; i++) {
    const a = rnd(i) * Math.PI * 2
    const z = 9 * (1 - ((rnd(i + 200) + trip * 0.16) % 1)) + 0.4
    const [r0, r1] = [700 / z, 700 / (z * (0.93 - 0.3 * k))]
    g.strokeStyle = `rgba(255,255,255,${clamp(1.2 - z / 8)})`
    g.lineWidth = 9 / z
    g.beginPath()
    g.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)
    g.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1)
    g.stroke()
  }
  // Små gamle tv'er med årets hændelser suser forbi.
  for (let i = 11; i >= 0; i--) {
    const z = 1.5 * (i + 1) - ((trip * 0.75) % 1.5)
    if (z < 0.5) continue
    const id = i + Math.floor((trip * 0.75) / 1.5)
    const a = id * 2.4
    g.globalAlpha = clamp((z - 0.5) * 2) * clamp((17 - z) / 5)
    at(g, cx + (Math.cos(a) * 780) / z, cy + (Math.sin(a) * 520) / z, 1.35 / z, Math.sin(id * 3 + t * 2) * 0.35, () => tv(g, THINGS[((id * 5) % THINGS.length + THINGS.length) % THINGS.length], id))
    g.globalAlpha = 1
  }
  // Uret for enden af tunnelen løber baglæns.
  at(g, cx, cy, 0.55 + easeIn(k) * 3.4, 0, () => {
    g.fillStyle = '#fff'
    circle(g, 0, 0, 122)
    g.fill()
    g.fillStyle = '#1b0b33'
    circle(g, 0, 0, 106)
    g.fill()
    g.fillStyle = '#00f0ff'
    for (let i = 0; i < 12; i++) at(g, 0, 0, 1, (i * Math.PI) / 6, () => g.fillRect(-4, -96, 8, 18))
    g.lineCap = 'round'
    for (const [len, w, speed, c] of [[52, 14, 1.4, '#fff'], [82, 9, 9, '#ff2bd6']] as const) {
      const a = -trip * speed * 0.35
      g.strokeStyle = c
      g.lineWidth = w
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(Math.sin(a) * len, -Math.cos(a) * len)
      g.stroke()
    }
  })
}

function tv(g: G, thing: string, id: number) {
  g.lineCap = 'round'
  g.strokeStyle = '#fff'
  g.lineWidth = 10
  g.beginPath()
  g.moveTo(-70, -210)
  g.lineTo(0, -140)
  g.lineTo(70, -210)
  g.stroke()
  g.fillStyle = `hsl(${(id * 67) % 360} 85% 55%)`
  box(g, -190, -145, 380, 290, 46)
  g.fill()
  g.stroke()
  g.fillStyle = '#0b1c3a'
  box(g, -155, -112, 310, 224, 40)
  g.fill()
  emoji(g, thing, 170)
}

function duel(g: G, t: number, title: string) {
  const s = t - CUE.drop
  // Ja og nej skubber til hinanden. Stregen mellem dem vipper på hvert slag.
  const beat = Math.floor(s / CUE.beat)
  const lean = (beat % 2 ? 1 : -1) * (t < CUE.end + 1 ? 1 : 0.4) * pulse(t, CUE.beat, CUE.drop)
  const mid = W / 2 + lean * 130
  g.save()
  shake(g, t, [...CUE.words, CUE.end], 30)
  half(g, [-200, mid + 190, mid - 190], -200, '#16a34a', '#0a5c2a', t)
  half(g, [W + 200, mid + 190, mid - 190], W + 200, '#ef4444', '#7f1220', -t)
  g.strokeStyle = '#fff'
  g.lineWidth = 22
  g.beginPath()
  g.moveTo(mid + 215, -100)
  g.lineTo(mid - 215, H + 100)
  g.stroke()

  const up = back(ramp(s, 0.05, 0.4))
  const swing = pulse(t, CUE.beat, CUE.drop)
  paddle(g, 350, mix(1700, 1010, up), -0.16 + (beat % 2 ? 0 : 0.2 * swing), '#22c55e', true)
  paddle(g, W - 350, mix(1700, 1010, up), 0.16 - (beat % 2 ? 0.2 * swing : 0), '#ff3b3b', false)

  confetti(g, t, CUE.end, W / 2, 420, ['#fff', '#ffe14d', '#00f0ff', '#ff2bd6'])

  // Navnet hamres ind, ét ord for hvert råb. Årstallet deles, så det følger "tyve" og "seksogtyve".
  const words = title.toUpperCase().split(' ')
  const last = words.pop() ?? ''
  const first = words.join(' ')
  const lines = [
    { text: first, y: 210, size: fit(g, first, 1500, 230), from: CUE.words[0], fill: '#fff' },
    { text: last, y: 480, size: fit(g, last, 1600, 370), from: CUE.words[1], fill: '#ffe14d', split: /^\d{4}/.test(last) ? 2 : 0 },
  ]
  for (const l of lines) {
    if (t < l.from) continue
    const k = ramp(t, l.from, 0.22)
    const parts = l.split ? [l.text.slice(0, l.split), l.text.slice(l.split)] : [l.text]
    g.font = RETRO(l.size)
    const whole = g.measureText(l.text).width
    let left = -whole / 2
    at(g, W / 2, l.y, mix(3.2, 1, easeOut(k)) + 0.05 * swing + 0.12 * hit(t, CUE.end), (1 - k) * 0.25 - 0.03, () => {
      const placed = parts.map((text, i) => {
        g.font = RETRO(l.size)
        const width = g.measureText(text).width
        const x = left + width / 2
        left += width
        return { text, x, k: i ? ramp(t, CUE.words[2], 0.22) : 1 }
      })
      for (const layer of [0, 1])
        for (const p of placed)
          if (p.k > 0)
            at(g, p.x, layer ? -l.size * 0.035 : 0, mix(3, 1, easeOut(p.k)), 0, () =>
              layer ? label(g, p.text, l.size, l.fill, '#0b0614', l.size * 0.09) : label(g, p.text, l.size, '#0b0614', '#0b0614', l.size * 0.16 + 26),
            )
    })
  }
  g.restore()
}

function half(g: G, [edge, top, bottom]: number[], outer: number, light: string, dark: string, t: number) {
  g.save()
  g.beginPath()
  g.moveTo(edge, -100)
  g.lineTo(top, -100)
  g.lineTo(bottom, H + 100)
  g.lineTo(edge, H + 100)
  g.clip()
  g.fillStyle = dark
  g.fillRect(-200, -100, W + 400, H + 200)
  g.fillStyle = light
  const x = outer < 0 ? 350 : W - 350
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + t * 0.25
    g.beginPath()
    g.moveTo(x, 760)
    g.lineTo(x + Math.cos(a) * 2200, 760 + Math.sin(a) * 2200)
    g.lineTo(x + Math.cos(a + 0.22) * 2200, 760 + Math.sin(a + 0.22) * 2200)
    g.fill()
  }
  for (let i = 0; i < 26; i++) {
    g.globalAlpha = 0.25
    circle(g, rnd(i) * W, H + 60 - ((rnd(i + 40) * 1200 + Math.abs(t) * 160) % 1250), 10 + rnd(i + 80) * 34)
    g.fill()
  }
  g.restore()
}

/** Skilt på en pind med flueben eller kryds. */
function paddle(g: G, x: number, y: number, angle: number, color: string, yes: boolean) {
  at(g, x, y, 1.12, angle, () => {
    g.fillStyle = '#fff4e0'
    box(g, -26, -60, 52, 360, 24)
    g.fill()
    g.fillStyle = '#00000055'
    circle(g, 12, -196, 196)
    g.fill()
    g.fillStyle = color
    g.strokeStyle = '#fff'
    g.lineWidth = 20
    circle(g, 0, -210, 186)
    g.fill()
    g.stroke()
    g.lineCap = g.lineJoin = 'round'
    g.lineWidth = 52
    g.beginPath()
    if (yes) {
      g.moveTo(-88, -204)
      g.lineTo(-24, -140)
      g.lineTo(94, -278)
    } else {
      g.moveTo(-74, -284)
      g.lineTo(74, -136)
      g.moveTo(74, -284)
      g.lineTo(-74, -136)
    }
    g.stroke()
  })
}
