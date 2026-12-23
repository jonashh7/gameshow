import { at, back, box, circle, clamp, confetti, easeInOut, easeOut, fit, flash, type G, H, hit, label, mix, pulse, ramp, rnd, shake, W } from './draw'

/** Tider i jinglen (sekunder), aflæst af lydbilledet. */
const CUE = {
  screw: 3.05, // "Find proptrækkeren"
  eyes: 4.5, // fløjtet begynder
  draw: 7.8, // stilhed
  aim: 9.9,
  shot: 10.86,
  words: [10.95, 11.4, 11.65], // "Hurtig" · "på" · "aftrækkeren"
  honk: [12.65, 12.9],
  beat: 0.5,
}

const GROUND = 850
const MEET = { x: W / 2, y: 470 }

/** Hurtig på aftrækkeren: to champagneflasker duellerer ved solnedgang, og propperne mødes i luften. */
export function drawAftraekker(g: G, t: number, title: string) {
  g.save()
  shake(g, t, [CUE.screw, CUE.shot, ...CUE.words, ...CUE.honk], 24)
  if (t >= CUE.eyes && t < CUE.draw) closeUp(g, t)
  else {
    desert(g, t)
    for (const side of [-1, 1]) shooter(g, t, side)
    tumbleweed(g, t < CUE.eyes ? t / CUE.eyes : (t - CUE.draw) / (CUE.aim - CUE.draw))
    corkscrew(g, t)
    corks(g, t)
  }
  // Sorte bjælker som i en western
  const bars = 105 * (1 - easeInOut(ramp(t, CUE.shot, 0.4)))
  g.fillStyle = '#000'
  g.fillRect(-100, -100, W + 200, 100 + bars)
  g.fillRect(-100, H - bars, W + 200, 200)
  if (t >= CUE.shot) sign(g, t, title)
  confetti(g, t, CUE.shot, MEET.x, MEET.y, ['#ffd91f', '#fff', '#ff8a3d', '#ff2bd6'])
  flash(g, hit(t, CUE.shot, 0.7), '255,244,210')
  g.restore()
}

function desert(g: G, t: number) {
  const sky = g.createLinearGradient(0, 0, 0, GROUND)
  sky.addColorStop(0, '#3b0f5c')
  sky.addColorStop(0.45, '#d4326b')
  sky.addColorStop(1, '#ffb545')
  g.fillStyle = sky
  g.fillRect(-100, -100, W + 200, GROUND + 100)
  // Solen synker langsomt
  const y = 590 + Math.min(t, 16) * 6
  g.fillStyle = '#ffe08a55'
  circle(g, W / 2, y, 350 + 12 * pulse(t, CUE.beat))
  g.fill()
  g.fillStyle = '#fff0b8'
  circle(g, W / 2, y, 285)
  g.fill()
  // Klippebjerge
  const rock = (x: number, w: number, h: number, c: string) => {
    g.fillStyle = c
    g.beginPath()
    g.moveTo(x - w * 0.62, GROUND)
    g.lineTo(x - w * 0.46, GROUND - h * 0.55)
    g.lineTo(x - w * 0.4, GROUND - h)
    g.lineTo(x + w * 0.38, GROUND - h * 0.97)
    g.lineTo(x + w * 0.45, GROUND - h * 0.5)
    g.lineTo(x + w * 0.64, GROUND)
    g.fill()
  }
  rock(180, 420, 330, '#9c2a5c')
  rock(1700, 520, 400, '#9c2a5c')
  rock(560, 240, 200, '#7a1f52')
  rock(1330, 200, 240, '#7a1f52')
  g.fillStyle = '#5a1640'
  g.fillRect(-100, GROUND, W + 200, 400)
  g.fillStyle = '#6f1d4a'
  for (let i = 0; i < 26; i++) {
    g.beginPath()
    g.ellipse(rnd(i) * W, GROUND + 25 + rnd(i + 30) * 190, 40 + rnd(i + 60) * 110, 7, 0, 0, 7)
    g.fill()
  }
  for (const [x, s] of [[90, 1], [1845, 1.25], [1490, 0.55], [430, 0.5]]) cactus(g, x, GROUND + 30 * s, s)
}

function cactus(g: G, x: number, y: number, s: number) {
  at(g, x, y, s, 0, () => {
    g.strokeStyle = '#1d3b33'
    g.lineCap = g.lineJoin = 'round'
    g.lineWidth = 54
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(0, -270)
    g.stroke()
    g.lineWidth = 34
    g.beginPath()
    g.moveTo(0, -110)
    g.lineTo(-78, -110)
    g.lineTo(-78, -190)
    g.moveTo(0, -150)
    g.lineTo(78, -150)
    g.lineTo(78, -235)
    g.stroke()
  })
}

/** Champagneflaske med cowboyhat, støvler og bandana. Før skuddet står den op; så trækker den og sigter. */
function shooter(g: G, t: number, side: number) {
  const aim = back(ramp(t, CUE.aim, 0.22))
  const nervous = t > CUE.draw && t < CUE.aim ? Math.sin(t * 60) * 5 * ramp(t, CUE.draw, CUE.aim - CUE.draw) : 0
  const kick = hit(t, CUE.shot - 0.22, 0.5)
  const away = easeInOut(ramp(t, CUE.shot + 0.05, 0.5))
  const x = W / 2 + side * (640 + kick * 90 + away * 130) + nervous
  g.fillStyle = '#0004'
  g.beginPath()
  g.ellipse(x, GROUND + 95, 190, 24, 0, 0, 7)
  g.fill()
  at(g, x, GROUND + 90, [-side * 1.12, 1.12], 0, () => {
    // Støvler
    g.fillStyle = '#4a2413'
    for (const f of [-52, 28]) {
      box(g, f - 26, -95, 56, 92, 14)
      g.fill()
      box(g, f - 26, -36, 100, 36, 16)
      g.fill()
    }
    at(g, 0, -90, 1, aim * 1.12 - kick * 0.35 + Math.sin(t * 3) * 0.02, () => bottle(g, t, t < CUE.shot - 0.22, side > 0 ? '#0f6b4f' : '#1f4f9c'))
  })
}

function bottle(g: G, t: number, cork: boolean, color: string) {
  g.lineWidth = 9
  g.strokeStyle = '#140a1f'
  g.lineJoin = 'round'
  if (cork) {
    g.fillStyle = '#e8b878'
    box(g, -27, -500, 54, 62, 16)
    g.fill()
    g.stroke()
  }
  g.fillStyle = color
  g.beginPath()
  g.moveTo(-92, 0)
  g.lineTo(-92, -215)
  g.bezierCurveTo(-92, -300, -34, -310, -32, -380)
  g.lineTo(-32, -450)
  g.lineTo(32, -450)
  g.lineTo(32, -380)
  g.bezierCurveTo(34, -310, 92, -300, 92, -215)
  g.lineTo(92, 0)
  g.closePath()
  g.fill()
  g.stroke()
  g.fillStyle = '#ffd24a'
  box(g, -36, -450, 72, 74, 8)
  g.fill()
  g.stroke()
  g.fillStyle = '#ffffff3a'
  box(g, -74, -215, 20, 185, 10)
  g.fill()
  // Bandana
  g.fillStyle = '#e02e3d'
  g.beginPath()
  g.moveTo(-96, -118)
  g.lineTo(96, -118)
  g.lineTo(10, -22)
  g.closePath()
  g.fill()
  g.stroke()
  // Øjne og vrede bryn
  for (const e of [-26, 40]) {
    g.fillStyle = '#fff'
    circle(g, e, -180, 25)
    g.fill()
    g.fillStyle = '#140a1f'
    circle(g, e + 8, -176, 11)
    g.fill()
  }
  g.lineWidth = 14
  g.beginPath()
  g.moveTo(-58, -222)
  g.lineTo(-6, -200)
  g.moveTo(76, -222)
  g.lineTo(24, -200)
  g.stroke()
  // Hat
  g.lineWidth = 9
  at(g, 0, -262 - 8 * pulse(t, CUE.beat) - 70 * Math.max(...CUE.honk.map((h) => hit(t, h, 0.4))), 1, 0, () => {
    g.fillStyle = '#8a4b20'
    g.beginPath()
    g.moveTo(-82, 0)
    g.bezierCurveTo(-90, -100, -50, -128, 0, -96)
    g.bezierCurveTo(50, -128, 90, -100, 82, 0)
    g.closePath()
    g.fill()
    g.stroke()
    g.beginPath()
    g.moveTo(-190, -26)
    g.bezierCurveTo(-120, 34, 120, 34, 190, -26)
    g.bezierCurveTo(130, 0, -130, 0, -190, -26)
    g.fill()
    g.stroke()
  })
}

/** Klassikeren: to par øjne over hinanden, helt tæt på. */
function closeUp(g: G, t: number) {
  const k = ramp(t, CUE.eyes, CUE.draw - CUE.eyes)
  for (const row of [0, 1]) {
    const enter = easeOut(ramp(t, CUE.eyes + row * CUE.beat, 0.25))
    g.save()
    g.beginPath()
    g.rect(-100, row * (H / 2) - (row ? 0 : 100), W + 200, H / 2 + 100)
    g.clip()
    g.fillStyle = row ? '#0f6b4f' : '#1f4f9c'
    g.fillRect(-100, -100, W + 200, H + 200)
    const x = W / 2 + (row ? 1 : -1) * (mix(1500, 0, enter) + mix(60, -60, k))
    at(g, x, 330 + row * (H / 2 - 55), 1 + 0.12 * k, 0, () => {
      const blink = t > CUE.draw - 0.5 && row ? clamp(Math.abs(t - CUE.draw + 0.35) * 9) : 1
      const squint = mix(1, 0.5, k) * blink
      for (const e of [-300, 300]) {
        g.save()
        g.beginPath()
        g.ellipse(e, 0, 215, 135 * squint + 1, 0, 0, 7)
        g.fillStyle = '#fff'
        g.fill()
        g.lineWidth = 18
        g.strokeStyle = '#140a1f'
        g.stroke()
        g.clip()
        const look = Math.sin(t * 5 + row * 2) * 55
        g.fillStyle = row ? '#c2410c' : '#7c3aed'
        circle(g, e + look, 0, 92)
        g.fill()
        g.fillStyle = '#140a1f'
        circle(g, e + look, 0, 48)
        g.fill()
        g.fillStyle = '#fff'
        circle(g, e + look + 28, -30, 17)
        g.fill()
        g.restore()
        g.strokeStyle = '#140a1f'
        g.lineCap = 'round'
        g.lineWidth = 54
        const inward = e < 0 ? 1 : -1
        g.beginPath()
        g.moveTo(e - 230 * inward, -190)
        g.lineTo(e + 200 * inward, -120 + 30 * k)
        g.stroke()
      }
      // Hattens skygge
      g.fillStyle = '#6b3816'
      g.beginPath()
      g.ellipse(0, -390, 1250, 205, 0, 0, 7)
      g.fill()
      // En sveddråbe løber ned
      const d = (t * 0.8 + row * 0.5) % 1
      at(g, 620, -120 + d * 330, 1.5 * Math.sin(d * Math.PI), 0, () => {
        g.fillStyle = '#9be8ff'
        g.beginPath()
        g.moveTo(0, -44)
        g.bezierCurveTo(38, 8, 26, 40, 0, 40)
        g.bezierCurveTo(-26, 40, -38, 8, 0, -44)
        g.fill()
      })
    })
    g.restore()
  }
  g.fillStyle = '#000'
  g.fillRect(-100, H / 2 - 14, W + 200, 28)
}

function tumbleweed(g: G, k: number) {
  if (k < 0 || k > 1) return
  const x = mix(-120, W + 120, k)
  const y = GROUND + 60 - Math.abs(Math.sin(k * 17)) * 100
  at(g, x, y, 1, k * 22, () => {
    g.strokeStyle = '#c98b4a'
    g.lineWidth = 6
    for (let i = 0; i < 11; i++) {
      g.beginPath()
      g.ellipse(0, 0, 70, 18 + ((i * 17) % 52), i * 0.6, 0, 7)
      g.stroke()
    }
  })
}

/** Proptrækkeren falder ned midt i duellen og borer sig fast i sandet. */
function corkscrew(g: G, t: number) {
  const k = ramp(t, CUE.screw, 0.22)
  if (k <= 0 || t > CUE.shot) return
  const settle = easeInOut(ramp(t, CUE.screw + 0.22, 0.8))
  const wobble = Math.sin(t * 30) * 0.18 * hit(t, CUE.screw + 0.22, 0.9)
  at(g, W / 2, mix(-300, GROUND + 80, k) + settle * 40, 1.25, wobble, () => {
    g.lineCap = 'round'
    for (const [c, w] of [['#140a1f', 26], ['#dfe6ee', 13]] as const) {
      g.strokeStyle = c
      g.lineWidth = w
      g.beginPath()
      g.moveTo(0, -270)
      for (let y = -215; y <= 0; y += 5) g.lineTo(Math.sin(y * 0.115 + settle * 14) * 24 * Math.min(1, -y / 30), y)
      g.stroke()
    }
    g.fillStyle = '#c0392b'
    g.strokeStyle = '#140a1f'
    g.lineWidth = 9
    box(g, -112, -318, 224, 58, 28)
    g.fill()
    g.stroke()
  })
}

/** Propperne flyver mod hinanden med skum efter sig. */
function corks(g: G, t: number) {
  const from = CUE.shot - 0.22
  if (t < from) return
  const k = ramp(t, from, 0.22)
  for (const side of [-1, 1]) {
    const muzzle = { x: W / 2 + side * 170, y: GROUND - 300 }
    // Skum
    const foam = t - from
    if (foam < 1.6)
      for (let i = 0; i < 34; i++) {
        const s = foam - i * 0.012
        if (s < 0) continue
        const px = W / 2 + side * (190 - s * (260 + rnd(i) * 520))
        const py = muzzle.y + 70 - s * (260 + rnd(i + 9) * 260) + s * s * 760
        g.fillStyle = `rgba(255,250,225,${clamp(1.1 - s)})`
        circle(g, px, py, 12 + rnd(i + 20) * 26)
        g.fill()
      }
    if (k < 1)
      at(g, mix(W / 2 + side * 190, MEET.x + side * 24, k), mix(GROUND - 250, MEET.y, k), 1.6, side * t * 30, () => {
        g.fillStyle = '#e8b878'
        g.strokeStyle = '#140a1f'
        g.lineWidth = 7
        box(g, -24, -30, 48, 60, 12)
        g.fill()
        g.stroke()
      })
  }
}

/** Navnet på et træskilt, der falder ned i kæder. Hvert ord bliver skudt på plads. */
function sign(g: G, t: number, title: string) {
  const words = title.toUpperCase().split(' ')
  const last = words.pop() ?? ''
  const lines = words.length ? [words.join(' '), last] : [last]
  const drop = back(ramp(t, CUE.shot + 0.02, 0.35))
  const swing = Math.sin((t - CUE.shot) * 5) * 0.05 * Math.exp(-(t - CUE.shot) * 0.8)
  const h = lines.length * 235 + 90
  at(g, W / 2, -60, 1, swing, () => {
    g.translate(0, mix(-800, 0, drop))
    g.strokeStyle = '#2a1408'
    g.lineWidth = 16
    g.setLineDash([26, 12])
    for (const x of [-620, 620]) {
      g.beginPath()
      g.moveTo(x, -300)
      g.lineTo(x, 170)
      g.stroke()
    }
    g.setLineDash([])
    g.fillStyle = '#0006'
    box(g, -770 + 16, 160 + 22, 1540, h, 26)
    g.fill()
    g.fillStyle = '#a8602c'
    box(g, -770, 160, 1540, h, 26)
    g.fill()
    g.save()
    g.clip()
    g.strokeStyle = '#7d421a'
    g.lineWidth = 8
    for (let i = 1; i < 7; i++) {
      g.beginPath()
      g.moveTo(-770, 160 + (i * h) / 7)
      g.bezierCurveTo(-300, 160 + (i * h) / 7 + 22 * Math.sin(i), 300, 160 + (i * h) / 7 - 22, 770, 160 + (i * h) / 7)
      g.stroke()
    }
    g.restore()
    g.strokeStyle = '#4a2413'
    g.lineWidth = 18
    box(g, -770, 160, 1540, h, 26)
    g.stroke()
    lines.forEach((text, i) => {
      const from = i === lines.length - 1 ? CUE.words[2] : CUE.words[0]
      if (t < from) return
      const k = easeOut(ramp(t, from, 0.16))
      at(g, 0, 160 + 45 + 235 * i + 118, mix(2.6, 1, k), 0, () => label(g, text, fit(g, text, 1390, 190), '#fff0b8', '#2a1408', 34))
    })
    // Skudhuller
    ;[[-690, 235, 0], [705, 300, 1], [-655, 610, 2], [660, 640, 2], [610, 215, 1]].forEach(([x, y, n]) => {
      if (t < CUE.words[n] || y > 160 + h - 40) return
      g.fillStyle = '#1a0a04'
      circle(g, x, y, 20)
      g.fill()
      g.strokeStyle = '#e0a06a'
      g.lineWidth = 5
      g.stroke()
    })
  })
}
