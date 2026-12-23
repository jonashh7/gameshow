import { at, back, box, circle, clamp, confetti, easeIn, easeInOut, easeOut, emoji, flash, type G, H, hit, label, mix, pulse, ramp, rays, rnd, shake, W } from './draw'

/** Tider i jinglen (sekunder), aflæst af lydbilledet. */
const CUE = {
  big: 0.75, // "stort" rammer 0,25 sek. senere
  small: 1.4,
  all: 1.95, // "og alt deri"
  suck: 2.75,
  open: 3.9, // "Fri kategori!"
  again: [7.9, 8.5], // "Fri" · "kategori!"
  end: 11.7,
  beat: 0.5,
}

const STUFF = ['🍕', '🎮', '🦖', '🎸', '🏀', '🧀', '🚗', '🦄', '💡', '🌍', '🎩', '🍔', '🚲', '🧦', '🐙', '🎺', '🧊', '🥨', '⛵', '🪩', '🦩', '🍩', '📎', '🧸', '🎯', '🥁']
const COLORS = ['#ff2bd6', '#00b8ff', '#ff8a3d', '#8b3dff', '#12b76a', '#ff3b5c']
const INK = '#1b0b33'
const BOX = { x: W / 2, y: 800 }

/** Fri kategori: stort og småt vælter ind i en farvestrålende tegneserie, suges ned i en kasse og bliver til en plade. */
export function drawFriKategori(g: G, t: number, title: string) {
  const opened = t >= CUE.open
  const bounce = pulse(t, CUE.beat, CUE.open % CUE.beat)
  g.save()
  shake(g, t, [CUE.big + 0.25, CUE.open, CUE.again[0], CUE.end], 24)
  g.fillStyle = opened ? '#ff5fd2' : '#ffd91f'
  g.fillRect(-100, -100, W + 200, H + 200)
  rays(g, W / 2, opened ? 760 : 620, 14, t * 0.22, opened ? '#ff86de' : '#ffe866')
  dots(g, t, opened ? '#e0259f' : '#ff9d1f')

  const suck = easeIn(ramp(t, CUE.suck, CUE.open - CUE.suck - 0.25))
  if (!opened) {
    flood(g, t, suck)
    // Stort …
    const land = ramp(t, CUE.big, 0.25)
    const squash = hit(t, CUE.big + 0.25, 0.5)
    const s = 1 - suck
    if (land > 0 && s > 0.02) {
      at(g, mix(BOX.x, W / 2 - 60, s), mix(BOX.y - 80, mix(-500, 640, easeIn(land)), s), [s * (1 + 0.28 * squash + 0.03 * bounce), s * (1 - 0.3 * squash - 0.04 * bounce)], suck * 7, () => {
        g.fillStyle = '#0003'
        g.beginPath()
        g.ellipse(0, 330, 370, 46, 0, 0, 7)
        g.fill()
        emoji(g, '🐘', 680)
      })
    }
    // … og småt
    const pop = back(ramp(t, CUE.small, 0.3))
    if (t >= CUE.small && s > 0.02) at(g, mix(BOX.x, W / 2 + 560, s), mix(BOX.y - 80, 850 - Math.abs(Math.sin((t * Math.PI) / CUE.beat)) * 70, s), pop * s, suck * -9, () => emoji(g, '🐭', 130))
  }
  chest(g, t)
  if (opened) {
    parade(g, t)
    board(g, t, title, bounce)
  }
  confetti(g, t, CUE.end, W / 2, 500, ['#fff', '#ffd91f', '#00e5ff', '#8b3dff', '#12d683'], 170)
  confetti(g, t, CUE.open, BOX.x, BOX.y - 100, ['#fff', '#ffd91f', '#00e5ff', '#8b3dff', '#12d683'], 170)
  flash(g, hit(t, CUE.open, 0.6))
  g.restore()
}

/** Raster som i en gammel tegneserie. */
function dots(g: G, t: number, color: string) {
  g.fillStyle = color
  const step = 60
  g.beginPath()
  for (let row = 0; row < 11; row++) {
    const y = H - row * step + 20
    for (let col = -1; col < W / step + 1; col++) {
      const x = col * step + (row % 2 ? step / 2 : 0) + ((t * 30) % step)
      const r = 25 * (1 - row / 11)
      g.moveTo(x + r, y)
      g.arc(x, y, r, 0, 7)
    }
  }
  g.fill()
}

/** Alt muligt hopper frem overalt og hvirvles til sidst ned i kassen. */
function flood(g: G, t: number, suck: number) {
  for (let i = 0; i < 46; i++) {
    const k = ramp(t, CUE.all + (i / 46) * (CUE.suck - CUE.all - 0.35), 0.3)
    if (k <= 0) continue
    const x0 = ((i * 397) % W) * 0.96 + 40
    const y0 = 90 + ((i * 263) % 860)
    const late = clamp(suck * 1.5 - rnd(i) * 0.5)
    const a = Math.atan2(y0 - BOX.y, x0 - BOX.x) + late * 4.5
    const d = Math.hypot(y0 - BOX.y, x0 - BOX.x) * (1 - late)
    const size = (0.45 + rnd(i + 7) * 1.1) * back(k) * (1 - late * 0.85)
    if (late >= 1) continue
    at(g, BOX.x + Math.cos(a) * d, BOX.y - 60 + Math.sin(a) * d, size, Math.sin(t * 4 + i) * 0.25 + late * 8, () => emoji(g, STUFF[i % STUFF.length], 170))
  }
}

/** Til sidst danser det hele forbi i bunden. */
function parade(g: G, t: number) {
  const s = t - CUE.open - 0.9
  if (s < 0) return
  const crew = ['🐘', '🐭', ...STUFF.slice(0, 10)]
  const gap = 215
  const total = crew.length * gap
  crew.forEach((c, i) => {
    const x = ((i * gap + s * 170) % total) - 200
    const hop = Math.abs(Math.sin((t / CUE.beat) * Math.PI + i * 0.5))
    at(g, x, mix(1300, 985, easeOut(clamp(s * 1.6 - i * 0.03))) - hop * 46, [1, 0.92 + hop * 0.12], Math.sin(t * 6 + i) * 0.12, () => emoji(g, c, c === '🐘' ? 210 : c === '🐭' ? 90 : 150))
  })
}

/** Kassen, der sluger det hele og eksploderer. */
function chest(g: G, t: number) {
  const inn = back(ramp(t, CUE.suck - 0.35, 0.35))
  if (t < CUE.suck - 0.35) return
  const wait = ramp(t, CUE.suck, CUE.open - CUE.suck)
  const opened = t >= CUE.open
  const gone = easeIn(ramp(t, CUE.open + 0.35, 0.5))
  const wobble = opened ? 0 : Math.sin(t * 46) * 0.05 * wait
  const swell = opened ? 1 + 0.2 * hit(t, CUE.open, 0.4) : 1 + 0.18 * wait
  at(g, BOX.x, mix(1500, BOX.y + 130, inn) + gone * 700, swell, wobble, () => {
    g.lineWidth = 14
    g.strokeStyle = INK
    g.lineJoin = 'round'
    g.fillStyle = '#3a1266'
    g.beginPath()
    g.ellipse(0, -150, 250, 50, 0, 0, 7)
    g.fill()
    g.stroke()
    g.fillStyle = '#8b3dff'
    box(g, -250, -150, 500, 320, 26)
    g.fill()
    g.stroke()
    g.fillStyle = '#ffd91f'
    box(g, -50, -150, 100, 320, 4)
    g.fill()
    g.stroke()
    // Låget
    const fly = opened ? easeOut(ramp(t, CUE.open, 0.8)) : 0
    const lift = opened ? 0 : clamp((1 - wait) * 3) * 0.9
    at(g, 260 * lift + 900 * fly, -170 - 190 * lift - 2400 * fly, 1, 0.75 * lift + fly * 9, () => {
      g.fillStyle = '#a865ff'
      box(g, -280, -50, 560, 96, 22)
      g.fill()
      g.stroke()
      g.fillStyle = '#ffd91f'
      box(g, -58, -50, 116, 96, 4)
      g.fill()
      g.stroke()
    })
  })
}

/** Navnet som felter på en plade. Bogstaverne vendes ét for ét. */
function board(g: G, t: number, title: string, bounce: number) {
  const rows = title.toUpperCase().split(' ')
  const longest = Math.max(...rows.map((r) => r.length))
  const tile = Math.min(290, 1720 / longest - 16, 860 / rows.length - 20)
  const top = 440 - ((rows.length - 1) * (tile + 24)) / 2
  let n = 0
  rows.forEach((row, r) => {
    ;[...row].forEach((c, i) => {
      const id = n++
      const k = ramp(t, CUE.open + 0.05 + id * 0.05, 0.5)
      if (k <= 0) return
      const x = W / 2 + (i - (row.length - 1) / 2) * (tile + 16)
      const y = top + r * (tile + 24)
      const e = easeInOut(k)
      // Anden gang navnet synges, hopper hver række på sit ord.
      const jump = Math.sin(ramp(t, CUE.again[Math.min(r, 1)] + i * 0.03, 0.45) * Math.PI) * 120
      const wave = Math.sin(t * 5 - id * 0.6) * 9 * k - jump
      const flip = Math.cos((1 - e) * Math.PI * 3)
      const arc = Math.sin(e * Math.PI) * 330
      at(g, mix(BOX.x, x, e), mix(BOX.y - 60, y, e) - arc + wave, [flip * (1 + 0.03 * bounce), 1 + 0.03 * bounce], (1 - e) * 2 + (rnd(id) - 0.5) * 0.12, () => {
        const h = tile / 2
        g.fillStyle = INK
        box(g, -h + 12, -h + 16, tile, tile, tile * 0.17)
        g.fill()
        g.fillStyle = flip < 0 ? '#fff' : COLORS[id % COLORS.length]
        box(g, -h, -h, tile, tile, tile * 0.17)
        g.fill()
        g.lineWidth = 12
        g.strokeStyle = INK
        g.stroke()
        if (flip > 0) {
          label(g, c, tile * 0.66, '#fff', INK, tile * 0.1)
          g.fillStyle = '#ffffff66'
          circle(g, -h * 0.66, -h * 0.66, tile * 0.06)
          g.fill()
        }
      })
    })
  })
}
