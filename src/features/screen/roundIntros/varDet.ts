import { at, back, clamp, easeInOut, easeOut, type G, H, hit, mix, pulse, ramp, RETRO, rnd, sprite, TAU, W } from './draw'
import { ring, sparks } from './stage'

/** Tiderne i Jonas' sang (sekunder), målt i lydfilen. Skiftes sangen ud, skal de måles igen. */
const BEAT = 0.4188
/** "Var", "det" */
const WORDS = [0.42, 0.64]
/** "tyve" låser 20, "seks" låser det sidste hjul og "tyve" det tredje. */
const TYVE = 1.1
const SEKS = 1.93
const OG_TYVE = 2.57
const LOCKS = [TYVE, TYVE + 0.08, OG_TYVE, SEKS]
/** Spørgsmålstegnet */
const MARK = 2.99
/** Trommerne, hvor det sidste hjul kommer i tvivl: et år for lidt, et for meget og så tilbage */
const DOUBT = [3.4, 3.62, 3.81]
const DROP = 4.02
const ENDS = [4.24, 4.44, 5.28, 5.92]

const HORIZON = 770
const DRUM = { w: 296, h: 430, gap: 20 }
const MACHINE = { w: 4 * DRUM.w + 3 * DRUM.gap + 110, h: DRUM.h + 110, y: 650 }
const SUNSET = '#ff7a3d'

/** Var det 2026?: et tælleværk ruller gennem årene foran en solnedgang og låser fast, mens årstallet bliver sunget. */
export function drawVarDet(g: G, t: number, title: string) {
  const [, before, year, mark] = title.match(/^(.*?)\s*(\d{4})(\D*)$/) ?? ['', title, '2026', '?']
  const beat = pulse(t - TYVE % BEAT, BEAT)
  const big = hit(t, DROP, 0.4)
  const small = Math.max(...[...LOCKS, MARK, ...ENDS].map((at) => hit(t, at, 0.3)))
  if (t < WORDS[0]) {
    // Alle tal og bogstaver gøres klar bag billedet, så det ikke hakker, når de lander.
    for (let d = 0; d < 10; d++) for (const fast of [true, false]) at(g, W / 2, H / 2, 0.2, 0, () => number(g, d, fast))
    if (mark.trim()) at(g, W / 2, H / 2, 0.2, 0, () => chrome(g, mark.trim(), 520))
  }
  g.save()
  const quake = Math.max(big, 0.4 * small)
  g.translate(Math.sin(t * 91) * 18 * quake, Math.cos(t * 77) * 14 * quake)
  sunset(g, t, beat)
  ring(g, t - DROP, SUNSET)

  // Tælleværket står i midten, til spørgsmålstegnet skal have plads.
  const aside = mark.trim() ? easeInOut(ramp(t, MARK - 0.12, 0.25)) : 0
  at(g, mix(W / 2, 800, aside), MACHINE.y, 1 + 0.03 * small + 0.05 * big, 0, () => machine(g, t, year))
  if (t >= MARK && mark.trim()) {
    const doubt = t < DROP ? Math.sin((t - MARK) * 16) * 0.16 * ramp(t, DOUBT[0] - 0.1, 0.1) : 0
    const size = mix(0.2, 1, back(ramp(t, MARK, 0.25))) + 0.05 * beat + 0.18 * big + 0.05 * small
    at(g, 1668, MACHINE.y - 10, size, 0.08 + doubt, () => chrome(g, mark.trim(), 520))
  }
  words(g, t, before.toUpperCase().split(' ').filter(Boolean), beat, big)
  sparks(g, t - DROP)

  const light = 0.65 * big + 0.14 * small
  if (light > 0.01) {
    g.fillStyle = `rgba(255,240,220,${light})`
    g.fillRect(-100, -100, W + 200, H + 200)
  }
  g.restore()
  // Tænder op fra sort
  if (t < 0.25) {
    g.fillStyle = `rgba(0,0,0,${1 - Math.max(0, t) / 0.25})`
    g.fillRect(0, 0, W, H)
  }
}

/** Ordene før årstallet lander ét for ét øverst. */
function words(g: G, t: number, list: string[], beat: number, big: number) {
  const size = 190
  g.font = RETRO(size)
  const space = size * 0.36
  const widths = list.map((w) => g.measureText(w).width)
  const total = widths.reduce((a, b) => a + b, 0) + space * (list.length - 1)
  const fit = Math.min(1, 1700 / total)
  let left = (-total / 2) * fit
  list.forEach((word, i) => {
    const x = left + (widths[i] / 2) * fit
    left += (widths[i] + space) * fit
    const k = ramp(t, WORDS[Math.min(i, WORDS.length - 1)], 0.16)
    g.globalAlpha = clamp(k * 3)
    at(g, W / 2 + x, 205, fit * (mix(2.2, 1, easeOut(k)) + 0.015 * beat + 0.06 * big), 0, () => chrome(g, word, size))
    g.globalAlpha = 1
  })
}

/** Kromskrift fra 80'erne: himmel foroven, horisont i midten og solnedgang forneden. */
function chrome(g: G, text: string, size: number) {
  g.font = RETRO(size)
  const w = Math.ceil(g.measureText(text).width + size * 0.7)
  sprite(g, `krom|${text}|${size}|${document.fonts.check(RETRO(100))}`, [w, Math.ceil(size * 1.6)], 1.2, (own) => {
    own.font = RETRO(size)
    own.textAlign = 'center'
    own.textBaseline = 'middle'
    own.lineJoin = 'round'
    own.shadowColor = '#ff2b8a'
    own.shadowBlur = size * 0.22
    own.strokeStyle = '#3a0b4f'
    own.lineWidth = size * 0.13
    own.strokeText(text, 0, 0)
    own.shadowBlur = 0
    own.strokeStyle = '#fff'
    own.lineWidth = size * 0.05
    own.strokeText(text, 0, 0)
    const metal = own.createLinearGradient(0, -size * 0.37, 0, size * 0.37)
    for (const [stop, color] of [[0, '#2f7dff'], [0.3, '#a6e4ff'], [0.49, '#ffffff'], [0.5, '#5a1070'], [0.68, '#ff3d9a'], [0.88, '#ffb347'], [1, '#fff3b0']] as const) metal.addColorStop(stop, color)
    own.fillStyle = metal
    own.fillText(text, 0, 0)
  })
}

/** Hvor langt et hjul er rullet, talt i cifre. Hele tal er et ciffer lige midt for. */
function turned(t: number, reel: number, digit: number) {
  const lock = LOCKS[reel]
  if (t < lock) return digit + 100 - (lock - t) * (17 + reel * 2)
  const s = t - lock
  let p = digit + 100 + 0.22 * Math.exp(-s * 9) * Math.sin(s * 34) // fjedrer på plads
  if (reel === 3) {
    p -= easeInOut(ramp(t, DOUBT[0], 0.1))
    p += 2 * easeInOut(ramp(t, DOUBT[1], 0.1))
    p += 9 * ramp(t, DOUBT[2], DROP - DOUBT[2])
  }
  return p
}

/** Tælleværket med fire hjul og pærer hele vejen rundt. */
function machine(g: G, t: number, year: string) {
  sprite(g, 'kasse', [MACHINE.w + 120, MACHINE.h + 120], 1, (own) => {
    const { w, h } = MACHINE
    own.shadowColor = '#ff2b8a'
    own.shadowBlur = 50
    const metal = own.createLinearGradient(0, -h / 2, 0, h / 2)
    for (const [stop, color] of [[0, '#ff9ad0'], [0.12, '#e0218a'], [0.5, '#7a1177'], [0.88, '#c21a86'], [1, '#ffb0d8']] as const) metal.addColorStop(stop, color)
    own.fillStyle = metal
    own.beginPath()
    own.roundRect(-w / 2, -h / 2, w, h, 54)
    own.fill()
    own.shadowBlur = 0
    own.strokeStyle = '#ffd9ec'
    own.lineWidth = 5
    own.stroke()
    own.fillStyle = '#1a0630'
    own.beginPath()
    own.roundRect(-w / 2 + 42, -h / 2 + 42, w - 84, h - 84, 30)
    own.fill()
  })
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * (DRUM.w + DRUM.gap)
    const digit = Number(year[i])
    at(g, x, 0, 1, 0, () => drum(g, t, i, turned(t, i, digit)))
  }
  bulbs(g, t)
}

function drum(g: G, t: number, reel: number, p: number) {
  const { w, h } = DRUM
  const fast = t < LOCKS[reel] || (reel === 3 && t > DOUBT[2] && t < DROP)
  g.save()
  g.beginPath()
  g.roundRect(-w / 2, -h / 2, w, h, 22)
  g.clip()
  g.fillStyle = '#2a0f4d'
  g.fillRect(-w / 2, -h / 2, w, h)
  const near = Math.round(p)
  for (const n of [near - 1, near, near + 1]) {
    // Hjulet er rundt, så cifrene bliver fladere mod kanten.
    const a = (n - p) * 1.05
    if (Math.abs(a) > 1.5) continue
    at(g, 0, Math.sin(a) * h * 0.62, [1, Math.cos(a)], 0, () => number(g, ((n % 10) + 10) % 10, fast))
  }
  sprite(g, 'hjulskygge', [w, h], 1, (own) => {
    const shade = own.createLinearGradient(0, -h / 2, 0, h / 2)
    for (const [stop, color] of [[0, '#0a0216f2'], [0.24, '#0a021600'], [0.42, '#ffffff16'], [0.5, '#ffffff00'], [0.76, '#0a021600'], [1, '#0a0216f2']] as const) shade.addColorStop(stop, color)
    own.fillStyle = shade
    own.fillRect(-w / 2, -h / 2, w, h)
  })
  // Hjulet lyser op, når det låser.
  const glow = Math.max(hit(t, LOCKS[reel], 0.5), hit(t, DROP, 0.6))
  if (glow > 0.01) {
    g.globalCompositeOperation = 'lighter'
    g.fillStyle = `rgba(255,120,60,${0.6 * glow})`
    g.fillRect(-w / 2, -h / 2, w, h)
  }
  g.restore()
}

/** Et ciffer på hjulet. Når hjulet kører hurtigt, er det trukket ud, så det ligner fart. */
function number(g: G, digit: number, fast: boolean) {
  sprite(g, `ciffer|${digit}|${fast}|${document.fonts.check(RETRO(100))}`, [DRUM.w, DRUM.h], 1.2, (own) => {
    own.font = RETRO(330)
    own.textAlign = 'center'
    own.textBaseline = 'middle'
    const warm = own.createLinearGradient(0, -125, 0, 125)
    warm.addColorStop(0, '#fff7c2')
    warm.addColorStop(0.5, '#ffb23d')
    warm.addColorStop(1, '#ff3d7f')
    own.fillStyle = warm
    const smear = fast ? 9 : 1
    own.globalAlpha = fast ? 0.17 : 1
    for (let i = 0; i < smear; i++) own.fillText(String(digit), 0, 12 + (i - (smear - 1) / 2) * 17)
  })
}

const BULBS = (() => {
  const { w, h } = MACHINE
  const [x, y] = [w / 2 - 21, h / 2 - 21]
  const [nx, ny] = [22, 9]
  const spots: [number, number][] = []
  for (let i = 0; i < nx; i++) spots.push([mix(-x, x, i / nx) + 12, -y])
  for (let i = 0; i < ny; i++) spots.push([x, mix(-y, y, i / ny) + 12])
  for (let i = 0; i < nx; i++) spots.push([mix(x, -x, i / nx) - 12, y])
  for (let i = 0; i < ny; i++) spots.push([-x, mix(y, -y, i / ny) - 12])
  return spots
})()

function bulbs(g: G, t: number) {
  const step = Math.floor((t / BEAT) * (t < DROP ? 4 : 2))
  BULBS.forEach(([x, y], i) => {
    const on = t > DROP && t < DROP + 0.5 ? true : (i + 300 - (step % 300)) % 3 === 0
    at(g, x, y, 1, 0, () =>
      sprite(g, `pære|${on}`, 60, 1.2, (own) => {
        if (on) {
          const halo = own.createRadialGradient(0, 0, 4, 0, 0, 30)
          halo.addColorStop(0, '#ffe98acc')
          halo.addColorStop(1, '#ffe98a00')
          own.fillStyle = halo
          own.fillRect(-30, -30, 60, 60)
        }
        own.fillStyle = on ? '#fffbe0' : '#8a3a6a'
        own.beginPath()
        own.arc(0, 0, 10, 0, TAU)
        own.fill()
      }),
    )
  })
}

/** Solnedgang over havet med palmer. Alt det faste ligger i ét billede. */
function sunset(g: G, t: number, beat: number) {
  g.fillStyle = '#2a0f4d'
  g.fillRect(-100, -100, W + 200, H + 200)
  at(g, W / 2, H / 2, 1, 0, () => sprite(g, 'himmel', [W + 80, H + 80], 1, paintSky))
  // Stråler, der drejer langsomt bag solen, når årstallet er på plads
  const rays = 0.16 * ramp(t, DROP, 0.3)
  if (rays > 0) {
    g.save()
    g.beginPath()
    g.rect(-100, -100, W + 200, HORIZON + 100)
    g.clip()
    g.globalAlpha = rays * (0.8 + 0.4 * beat)
    g.fillStyle = '#ffe9a8'
    g.beginPath()
    for (let i = 0; i < 14; i++) {
      const a = (i / 14) * TAU + t * 0.12
      g.moveTo(W / 2, 480)
      g.lineTo(W / 2 + Math.cos(a) * 1500, 480 + Math.sin(a) * 1500)
      g.lineTo(W / 2 + Math.cos(a + 0.2) * 1500, 480 + Math.sin(a + 0.2) * 1500)
      g.closePath()
    }
    g.fill()
    g.restore()
  }
  at(g, W / 2, 480, 1 + 0.02 * beat, 0, () => sprite(g, 'sol', 940, 1, paintSun))
  at(g, W / 2, (HORIZON + H + 60) / 2, 1, 0, () => sprite(g, 'hav', [W + 80, H + 60 - HORIZON], 1, paintSea))
  // Solens spejling glimter i vandet
  g.fillStyle = '#ffd27a'
  for (let i = 0; i < 34; i++) {
    const y = HORIZON + 8 + (H - HORIZON) * (i / 34) ** 1.4
    const w = (60 + 520 * rnd(i)) * (0.7 + 0.3 * Math.sin(t * 3 + i * 1.7))
    g.globalAlpha = 0.5 - 0.35 * (i / 34)
    g.fillRect(W / 2 - w / 2 + Math.sin(t * 1.3 + i * 2.1) * 26, y, w, 3 + i * 0.14)
  }
  g.globalAlpha = 1
  const sway = Math.sin(t * 1.4) * 0.012
  at(g, 70, H + 30, 1, 0.05 + sway, () => palm(g))
  at(g, W - 60, H + 30, [-0.86, 0.86], -0.06 - sway, () => palm(g))
}

function paintSky(g: G) {
  const sky = g.createLinearGradient(0, -H / 2, 0, HORIZON - H / 2)
  for (const [stop, color] of [[0, '#2b1165'], [0.35, '#8a1c8c'], [0.65, '#ff3d7f'], [0.88, '#ff8a3d'], [1, '#ffc24d']] as const) sky.addColorStop(stop, color)
  g.fillStyle = sky
  g.fillRect(-W, -H, 2 * W, 2 * H)
}

/** Den klassiske solskive med striber skåret ud forneden. */
function paintSun(g: G) {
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

function paintSea(g: G) {
  const h = H + 60 - HORIZON
  const sea = g.createLinearGradient(0, -h / 2, 0, h / 2)
  sea.addColorStop(0, '#c22a7f')
  sea.addColorStop(0.35, '#6a1a7d')
  sea.addColorStop(1, '#1d0b45')
  g.fillStyle = sea
  g.fillRect(-W, -h / 2, 2 * W, h)
}

/** Sort palme med roden i 0,0, så den svajer om foden. */
function palm(g: G) {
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
