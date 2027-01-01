import { at, back, clamp, CYAN, easeIn, easeInOut, easeOut, type G, H, hit, mix, PINK, pulse, ramp, RETRO, sprite, TAU, W, YELLOW } from './draw'
import { ring, sign, sparks, widthOf } from './stage'
import { star } from './toon'
import { arena, belt, fighter, MAT, ROSA, TURKIS } from './wrestling'

/** Tiderne i musikken (sekunder). De er de samme i scripts/make-wrestling-sounds.py. */
const BEAT = 60 / 142
const DINGS = [0.1, 0.34, 0.58]
const START = 1.3
const CHARGE = 3
const LIFT = 3.55
const DROP = 4.94
const SLAM = 5.1
const NAME = 5.95
const BELT = 6.79
const END = 8

const LEFT_X = 620
const RIGHT_X = W - 620

/** Hvad tænker jeg på? i Body Slam-udgaven, hvor der kæmpes om mesterbæltet: klokken lyder, den ene løfter den anden og smækker ham i måtten, og så daler bæltet ned. */
export function drawBaelte(g: G, t: number, title: string) {
  const beat = t < START ? 0 : pulse(t - START, BEAT)
  const slam = hit(t, SLAM, 0.7)
  const end = hit(t, END, 0.4)
  g.save()
  const quake = Math.max(slam, 0.4 * end, 0.35 * hit(t, NAME), 0.35 * hit(t, BELT))
  g.translate(Math.sin(t * 91) * 30 * quake, Math.cos(t * 77) * 24 * quake)
  const close = easeInOut(ramp(t, START, LIFT - START)) * (1 - easeOut(ramp(t, LIFT, 0.5)))
  const zoom = 1 + 0.2 * close + 0.07 * slam
  g.save()
  g.translate(W / 2, 800)
  g.scale(zoom, zoom)
  g.translate(-W / 2, -800)
  arena(g)
  spots(g, t, beat)
  fight(g, t, beat)
  g.restore()

  // Hallen bliver mørk, når bæltet og navnet kommer
  g.fillStyle = `rgba(11,4,32,${0.74 * easeOut(ramp(t, NAME - 0.15, 0.4))})`
  g.fillRect(-100, -100, W + 200, H + 200)
  ring(g, t - SLAM, YELLOW)
  prize(g, t, beat)
  name(g, t, title, beat, end)
  sparks(g, t - BELT)
  const light = Math.max(0.9 * slam, 0.35 * hit(t, LIFT - 0.1, 0.2), 0.5 * hit(t, BELT, 0.3), 0.3 * end)
  if (light > 0.01) {
    g.fillStyle = `rgba(255,255,255,${light})`
    g.fillRect(-100, -100, W + 200, H + 200)
  }
  g.restore()
}

/** Ét lys for hvert slag på klokken: den ene, den anden og så begge. */
function spots(g: G, t: number, beat: number) {
  const on = DINGS.map((d) => ramp(t, d, 0.06))
  g.fillStyle = `rgba(5,2,12,${0.82 - 0.3 * on[0] - 0.2 * on[1] - 0.32 * on[2]})`
  g.fillRect(-100, -100, W + 200, H + 200)
  const beam = (key: string, color: string, x: number, sway: number, strength: number) => {
    g.globalAlpha = strength
    at(g, x, -40, 1, sway, () => sprite(g, `kegle${key}`, [900, 2200], 0.4, (own) => {
      const k = own.createLinearGradient(0, 0, 0, 1060)
      k.addColorStop(0, color)
      k.addColorStop(1, `${color}00`)
      own.fillStyle = k
      own.beginPath()
      own.moveTo(-30, 0)
      own.lineTo(30, 0)
      own.lineTo(330, 1080)
      own.lineTo(-330, 1080)
      own.fill()
    }))
    g.globalAlpha = 1
  }
  beam('rosa', PINK, LEFT_X, 0.05 * Math.sin(t * 1.3), on[0] * (0.45 + 0.25 * beat))
  beam('blå', CYAN, RIGHT_X, 0.05 * Math.sin(t * 1.1 + 2), on[1] * (0.45 + 0.25 * beat))
  beam('gul', YELLOW, W / 2, 0.08 * Math.sin(t * 0.9 + 1), on[2] * (0.25 + 0.3 * beat))
}

function fight(g: G, t: number, beat: number) {
  const run = easeIn(ramp(t, CHARGE, LIFT - CHARGE - 0.05))
  const bob = t > START && t < CHARGE ? 16 * beat : 0
  const a = mix(LEFT_X, W / 2 - 30, run)
  const shadow = (x: number, w: number) => {
    g.fillStyle = '#1a063055'
    g.beginPath()
    g.ellipse(x, MAT + 6, w, 20, 0, 0, TAU)
    g.fill()
  }
  shadow(a, 170)
  const holding = t >= LIFT && t < DROP
  const pose = t < LIFT ? 'klar' : t < SLAM ? 'loeft' : 'jubel'
  // Den, der bliver løftet
  const up = back(ramp(t, LIFT, 0.5))
  const down = easeIn(ramp(t, DROP, SLAM - DROP))
  const tremble = holding ? 5 * Math.sin(t * 46) * ramp(t, LIFT + 0.4, 0.3) : 0
  const victim = () => {
    if (t < LIFT) {
      const x = mix(RIGHT_X, W / 2 + 150, run)
      shadow(x, 170)
      at(g, x, MAT - bob, [-1, 1], 0, () => fighter(g, TURKIS, 'klar'))
      return
    }
    // Vandret over hovedet, og bagefter fladt på måtten
    const bounce = 70 * Math.abs(Math.sin(Math.PI * ramp(t, SLAM, 0.4))) * (1 - ramp(t, SLAM, 0.4))
    const x = mix(mix(W / 2 + 150, W / 2 - 290, up), W / 2 + 20, down)
    const y = mix(mix(MAT - 200, MAT - 690, up), MAT - 75 - bounce, down)
    if (t >= SLAM) shadow(x + 280, 330)
    at(g, x, y + tremble, [1, t < SLAM ? 1 : 1 - 0.25 * hit(t, SLAM, 0.2)], mix(0, Math.PI / 2, up), () => fighter(g, TURKIS, 'stiv'))
    if (t >= SLAM) for (let i = 0; i < 5; i++) {
      const k = t * 3 + (i / 5) * TAU
      star(g, x + 560 + Math.cos(k) * 120, y - 100 + Math.sin(k) * 34, 34, i % 2 ? YELLOW : '#ffffff')
    }
  }
  const victor = () => at(g, t >= SLAM ? mix(a, a - 250, easeOut(ramp(t, SLAM, 0.3))) : a, MAT - bob - (t >= SLAM ? 26 * beat : 0) + tremble * 0.5, [1, holding ? 0.97 : 1], 0, () => fighter(g, ROSA, pose))
  if (t < SLAM) {
    victor()
    victim()
  } else {
    victim()
    victor()
  }
}

/** Bæltet daler ned med stråler bagved og lander på slaget. */
function prize(g: G, t: number, beat: number) {
  if (t < 0.2) at(g, W / 2, -900, 1, 0, () => belt(g)) // tegnes på forhånd, så billedet ikke hakker
  if (t < NAME) return
  const land = back(ramp(t, NAME, BELT - NAME))
  const y = mix(-260, 318, land)
  g.save()
  g.translate(W / 2, y)
  g.rotate(t * 0.18)
  g.globalAlpha = 0.3 * ramp(t, BELT, 0.3) * (0.7 + 0.3 * beat)
  g.fillStyle = YELLOW
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU
    g.beginPath()
    g.moveTo(0, 0)
    g.lineTo(Math.cos(a - 0.09) * 1400, Math.sin(a - 0.09) * 1400)
    g.lineTo(Math.cos(a + 0.09) * 1400, Math.sin(a + 0.09) * 1400)
    g.fill()
  }
  g.restore()
  at(g, W / 2, y, 1.12 * (1 + 0.02 * beat + 0.08 * hit(t, BELT)), 0.03 * Math.sin(t * 1.5), () => belt(g))
  // Et glimt vandrer hen over guldet
  const k = ((t - BELT) % 2.4) / 0.9
  if (t > BELT && k < 1) star(g, W / 2 + mix(-400, 400, k), y - 60 + 50 * Math.cos(k * 6), 90 * Math.sin(Math.PI * clamp(k)), '#ffffff')
}

function name(g: G, t: number, title: string, beat: number, end: number) {
  if (!document.fonts.check(RETRO(100))) return
  let y = 690
  ;[title.toUpperCase(), 'BODY SLAM EDITION'].forEach((text, i) => {
    const size = Math.round(Math.min(150, 1660 / widthOf(g, text)))
    if (i) y += size * 1.35
    const image = sign(text, size, i ? YELLOW : PINK) // gøres klar allerede i optakten
    const from = i ? BELT : NAME
    if (t < from) return
    const bounce = 0.015 * beat + 0.06 * end
    at(g, W / 2, y, mix(2.6, 1, easeOut(ramp(t, from, 0.18))) + bounce, 0, () => g.drawImage(image, -W / 2, -size))
  })
}
