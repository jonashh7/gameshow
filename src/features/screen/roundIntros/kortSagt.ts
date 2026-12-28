import { at, back, CYAN, easeIn, type G, hit, mix, neon, PINK, PURPLE, ramp, sprite, TAU, YELLOW } from './draw'
import { scene, type Timing } from './stage'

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

/** En taleboble uden ord: to neonstreger. Halen peger ind mod uret. */
function paintBubble(g: G, side: number, color: string) {
  g.scale(side, 1)
  const shape = () => {
    g.roundRect(-120, -78, 240, 132, 40)
    g.moveTo(52, 54)
    g.lineTo(108, 104)
    g.lineTo(96, 40)
  }
  g.fillStyle = '#12051f'
  g.beginPath()
  shape()
  g.fill()
  neon(g, color, 11, 1, shape)
  neon(g, color, 9, 1, () => {
    g.moveTo(-70, -32)
    g.lineTo(70, -32)
    g.moveTo(-70 * side, 8)
    g.lineTo(20 * side, 8)
  })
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

/** Neonstopuret: viseren tikker én omgang, mens sangen bygger op, og går bagefter roligt videre. */
function watch(g: G, t: number) {
  // Viseren hopper et halvt slag ad gangen.
  const steps = Math.max(0, t - START) / (BEAT / 2)
  const jump = Math.floor(steps) + back(Math.min(1, (steps % 1) * 2.5))
  const lap = t < KORT ? Math.min(1, jump / TICKS) : Math.max(0, jump - TICKS) / 32
  const shiver = t < KORT ? Math.sin(t * 70) * 0.05 * ramp(t, NOW[5], KORT - NOW[5]) : 0
  at(g, 0, 30, 1, shiver, () => {
    g.fillStyle = '#0b0420cc'
    g.beginPath()
    g.arc(0, 0, 320, 0, TAU)
    g.fill()
    // Tiden, der er gået
    const from = -Math.PI / 2
    g.fillStyle = `${ORANGE}55`
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 290, from, from + (t < KORT ? lap : 1) * TAU)
    g.fill()
    neon(g, ORANGE, 20, 1, () => g.arc(0, 0, 320, 0, TAU))
    neon(g, ORANGE, 18, 1, () => {
      g.roundRect(-52, -424, 104, 52, 14)
      g.moveTo(0, -370)
      g.lineTo(0, -330)
      g.moveTo(246, -300)
      g.lineTo(290, -256)
    })
    for (let i = 0; i < 12; i++) at(g, 0, 0, 1, (i / 12) * TAU, () => neon(g, YELLOW, i % 3 ? 7 : 12, t < KORT && i / 12 > lap ? 0.15 : 1, () => {
      g.moveTo(0, -272)
      g.lineTo(0, i % 3 ? -248 : -230)
    }))
    at(g, 0, 0, 1, lap * TAU, () => neon(g, '#ffffff', 15, 1, () => {
      g.moveTo(0, 46)
      g.lineTo(0, -205)
    }))
    g.fillStyle = '#fff'
    g.beginPath()
    g.arc(0, 0, 22, 0, TAU)
    g.fill()
  })
}
