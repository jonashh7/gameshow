import { at, back, CYAN, easeIn, type G, hit, mix, PINK, PURPLE, ramp, sprite, TAU, YELLOW } from './draw'
import { scene, type Timing } from './stage'
import { INK, shape } from './toon'

const ORANGE = '#ff8a3d'

/** Tiderne i Jonas' sang (sekunder), målt i lydfilen. Skiftes sangen ud, skal de måles igen. */
const BEAT = 0.4314
const START = 0.15
/** "Har du ordet i din magt?" */
const ASK = [0.28, 0.42, 0.6, 1.1, 1.28, 1.6]
/** "Nu er det tid til", og så slaget før pausen */
const NOW = [2.7, 2.92, 3.05, 3.38, 3.82, 4.28]
const KORT = 5.06
const SAGT = 5.73
const DROP = 6.19
/** Trommerne i optakten */
const DRUMS = [START, 0.81, 1.68, 2.34, 4.28]
const TIMING: Timing = { beat: BEAT, from: START, name: KORT, lines: [KORT, SAGT], drop: DROP, ends: [6.42, 6.65] }
/** Så mange halve slag er der, til "Kort" bliver råbt. Det er præcis én omgang på uret. */
const TICKS = Math.round((KORT - START) / (BEAT / 2))

/** Talebobler rundt om uret, én for hvert ord i spørgsmålet. */
const BUBBLES = [
  { x: -640, y: -260, color: CYAN },
  { x: 640, y: -260, color: PINK },
  { x: -740, y: -10, color: YELLOW },
  { x: 740, y: -10, color: PURPLE },
  { x: -620, y: 240, color: PINK },
  { x: 620, y: 240, color: CYAN },
]

/** En taleboble, hvor ordene er streger. Halen peger ind mod uret. */
function paintBubble(g: G, side: number, color: string) {
  g.scale(side, 1)
  shape(g, color, () => {
    g.moveTo(-84, -80)
    g.lineTo(84, -80)
    g.quadraticCurveTo(126, -80, 126, -38)
    g.lineTo(126, 14)
    g.quadraticCurveTo(126, 52, 96, 55)
    g.lineTo(116, 108)
    g.lineTo(40, 56)
    g.lineTo(-84, 56)
    g.quadraticCurveTo(-126, 56, -126, 14)
    g.lineTo(-126, -38)
    g.quadraticCurveTo(-126, -80, -84, -80)
  }, 13)
  g.scale(side, 1) // linjerne læses altid fra venstre
  g.strokeStyle = INK
  g.lineCap = 'round'
  g.lineWidth = 17
  g.beginPath()
  for (const [x1, x2, y] of [[-74, -22, -34], [16, 74, -34], [-74, 20, 10]]) {
    g.moveTo(x1, y)
    g.lineTo(x2, y)
  }
  g.stroke()
}

/** Kort sagt: ordene i sangen popper op som talebobler, stopuret sluger dem igen, og når tiden er gået, bliver navnet råbt. */
export function drawKortSagt(g: G, t: number, title: string) {
  scene(
    g,
    t,
    title,
    ORANGE,
    () => {
      BUBBLES.forEach(({ x, y, color }, i) => {
        const eaten = easeIn(ramp(t, NOW[i], 0.3))
        const show = back(ramp(t, ASK[i], 0.2))
        const scale = t < ASK[i] || eaten >= 1 ? 0 : show * mix(1, 0.1, eaten)
        at(g, x * (1 - eaten), y * (1 - eaten), scale, 0, () => sprite(g, `boble${i}`, 360, 1.2, (own) => paintBubble(own, x < 0 ? 1 : -1, color)))
      })
      const thump = 0.07 * Math.max(...DRUMS.map((at) => hit(t, at, 0.3)), ...NOW.map((at) => 0.7 * hit(t, at + 0.28, 0.25)))
      at(g, 0, 0, 1 + thump, 0, () => watch(g, t))
    },
    TIMING,
  )
}

/** Stopuret: viseren tikker én omgang, mens sangen bygger op, og går bagefter roligt videre. */
function watch(g: G, t: number) {
  // Viseren hopper et halvt slag ad gangen.
  const steps = Math.max(0, t - START) / (BEAT / 2)
  const jump = Math.floor(steps) + back(Math.min(1, (steps % 1) * 2.5))
  const lap = t < KORT ? Math.min(1, jump / TICKS) : Math.max(0, jump - TICKS) / 32
  const shiver = t < KORT ? Math.sin(t * 70) * 0.05 * ramp(t, NOW[5], KORT - NOW[5]) : 0
  at(g, 0, 30, 1, shiver, () => {
    // Knappen bliver trykket ned, når uret går i gang, og når tiden er gået
    const press = 20 * Math.max(hit(t, START, 0.25), hit(t, KORT, 0.3))
    at(g, 0, press - 378, 1, 0, () => sprite(g, 'urknap', [180, 160], 1.2, paintButton))
    sprite(g, 'stopur', 860, 1.2, paintWatch)
    // Tiden, der er gået
    const from = -Math.PI / 2
    g.fillStyle = PINK
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 252, from, from + (t < KORT ? lap : 1) * TAU)
    g.fill()
    sprite(g, 'urskive', 540, 1.2, paintTicks)
    at(g, 0, 0, 1, lap * TAU, () =>
      shape(g, '#ffffff', () => {
        g.moveTo(-15, 56)
        g.lineTo(15, 56)
        g.lineTo(6, -206)
        g.lineTo(-6, -206)
      }, 11),
    )
    shape(g, YELLOW, () => g.arc(0, 0, 25, 0, TAU), 11)
  })
}

function paintButton(g: G) {
  shape(g, '#ffffff', () => g.rect(-24, -20, 48, 90), 13)
  shape(g, PINK, () => g.roundRect(-64, -62, 128, 58, 18), 13)
}

/** Urkassen uden viser: gul kant og lys skive. */
function paintWatch(g: G) {
  at(g, 0, 0, 1, 0.74, () => {
    shape(g, '#ffffff', () => g.rect(-20, -372, 40, 60), 13)
    shape(g, CYAN, () => g.roundRect(-42, -404, 84, 46, 14), 13)
  })
  shape(g, ORANGE, () => g.arc(0, 0, 326, 0, TAU), 15)
  shape(g, YELLOW, () => g.arc(0, 0, 300, 0, TAU), 1)
  shape(g, '#fff3df', () => g.arc(0, 0, 258, 0, TAU), 15)
  // Lyset på kanten
  g.strokeStyle = '#ffffffcc'
  g.lineWidth = 14
  g.lineCap = 'round'
  g.beginPath()
  g.arc(0, 0, 286, -2.6, -1.9)
  g.stroke()
}

function paintTicks(g: G) {
  g.strokeStyle = INK
  g.lineCap = 'round'
  for (let i = 0; i < 12; i++) at(g, 0, 0, 1, (i / 12) * TAU, () => {
    g.lineWidth = i % 3 ? 10 : 18
    g.beginPath()
    g.moveTo(0, -230)
    g.lineTo(0, i % 3 ? -212 : -192)
    g.stroke()
  })
}
