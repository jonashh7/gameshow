import { at, back, clamp, CYAN, easeIn, easeInOut, type G, hit, mix, neon, PINK, PURPLE, ramp, TAU, YELLOW } from './draw'
import { scene, type Timing } from './stage'

/** Tiderne i Jonas' sang (sekunder), målt i lydfilen. Skiftes sangen ud, skal de måles igen. */
const BEAT = 0.41
/** De fire hurtige slag, før sangen går i gang. */
const ROLL = [0.17, 0.28, 0.39, 0.5]
/** "mode, sport, politik, geografi" */
const SUNG = [1.02, 1.62, 2.23, 2.83]
/** Så er "geografi" sunget færdig. */
const SUNG_END = 3.75
/** Slagene under "Det er blevet tid til" */
const KICKS = [4.31, 4.93, 5.34, 5.55]
const FRI = 6.28
const KATEGORI = 6.75
const DROP = 7.58
const TIMING: Timing = { beat: BEAT, from: 1.02 % BEAT, name: FRI, lines: [FRI, KATEGORI], drop: DROP, ends: [10.24, 10.45, 10.65] }

const line = (g: G, ...points: number[]) => {
  g.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1])
}

/** Pladens otte felter: øverst de fire emner fra sangen, nederst fire andre. */
const TILES: { color: string; icon: (g: G) => void }[] = [
  {
    color: PINK, // mode: T-shirt
    icon: (g) => {
      line(g, -28, -62, -72, -36, -52, 2, -38, -6, -38, 64, 38, 64, 38, -6, 52, 2, 72, -36, 28, -62)
      g.quadraticCurveTo(0, -30, -28, -62)
    },
  },
  {
    color: YELLOW, // sport: fodbold
    icon: (g) => {
      g.arc(0, 0, 70, 0, TAU)
      const p = (i: number, r: number) => [Math.sin((i / 5) * TAU) * r, -Math.cos((i / 5) * TAU) * r]
      line(g, ...[0, 1, 2, 3, 4, 5].flatMap((i) => p(i, 28)))
      for (let i = 0; i < 5; i++) line(g, ...p(i, 28), ...p(i, 68))
    },
  },
  {
    color: CYAN, // politik: stemmeboks
    icon: (g) => {
      g.rect(-68, -6, 136, 72)
      line(g, -34, -6, -34, -72, 34, -72, 34, -6)
      line(g, -14, -52, 14, -24)
      line(g, 14, -52, -14, -24)
      line(g, -30, 22, 30, 22)
    },
  },
  {
    color: '#3dff8f', // geografi: globus
    icon: (g) => {
      g.arc(0, -14, 56, 0, TAU)
      g.moveTo(24, -14)
      g.ellipse(0, -14, 24, 56, 0, 0, TAU)
      line(g, -56, -14, 56, -14)
      line(g, 0, 44, 0, 70)
      line(g, -36, 70, 36, 70)
    },
  },
  {
    color: PURPLE, // musik: node
    icon: (g) => {
      line(g, -26, 44, -26, -56, 50, -70, 50, 30)
      g.moveTo(-26, 44)
      g.ellipse(-46, 44, 20, 15, 0, 0, TAU)
      g.moveTo(50, 30)
      g.ellipse(30, 30, 20, 15, 0, 0, TAU)
    },
  },
  {
    color: '#ff8a3d', // film: klaptræ
    icon: (g) => {
      g.rect(-66, -16, 132, 80)
      line(g, -66, -16, -72, -44, 56, -70, 62, -42, -66, -16)
      line(g, -34, -51, -20, -26)
      line(g, 8, -60, 22, -34)
    },
  },
  {
    color: PINK, // spil: controller
    icon: (g) => {
      g.roundRect(-76, -40, 152, 80, 40)
      line(g, -42, -16, -42, 16)
      line(g, -58, 0, -26, 0)
      g.moveTo(40, -12)
      g.arc(34, -12, 6, 0, TAU)
      g.moveTo(58, 12)
      g.arc(52, 12, 6, 0, TAU)
    },
  },
  {
    color: YELLOW, // viden: pære
    icon: (g) => {
      g.moveTo(-22, 34)
      g.bezierCurveTo(-22, 8, -50, 0, -50, -28)
      g.bezierCurveTo(-50, -88, 50, -88, 50, -28)
      g.bezierCurveTo(50, 0, 22, 8, 22, 34)
      g.closePath()
      line(g, -18, 52, 18, 52)
      line(g, -8, 70, 8, 70)
    },
  },
]

/** Så stort er et felt med glød, og så skarpt tegnes det, fordi det bliver vist i stor størrelse. */
const BOX = 340
const SHARP = 2.2
const sprites: HTMLCanvasElement[] = []

/** Hvert felt tegnes én gang og genbruges, så introen kører jævnt. */
function tile(i: number) {
  if (sprites[i]) return sprites[i]
  const { color, icon } = TILES[i]
  const c = document.createElement('canvas')
  c.width = c.height = BOX * SHARP
  const g = c.getContext('2d')!
  g.scale(SHARP, SHARP)
  g.translate(BOX / 2, BOX / 2)
  g.fillStyle = '#12051f'
  g.beginPath()
  g.roundRect(-118, -118, 236, 236, 34)
  g.fill()
  g.fillStyle = `${color}38`
  g.fill()
  neon(g, color, 13, 1, () => g.roundRect(-118, -118, 236, 236, 34))
  neon(g, color, 9, 1, () => icon(g))
  return (sprites[i] = c)
}

/** Fri kategori: hvert emne i sangen får sit neonfelt, resten tændes på slagene, og på "Fri" springer de frem med navnet. */
export function drawFriKategori(g: G, t: number, title: string) {
  scene(
    g,
    t,
    title,
    CYAN,
    () => {
      const gather = easeIn(ramp(t, 5.62, FRI - 5.62))
      const spread = t < FRI ? 1 - gather : back(ramp(t, FRI, 0.4))
      const turn = t < FRI ? easeInOut(gather) * 3.2 : 0
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      const roll = Math.max(...ROLL.map((at) => hit(t, at, 0.12)))
      const chaseAt = Math.floor((t - DROP) / BEAT)
      const draw = (i: number) => {
        const from = i < 4 ? SUNG[i] : KICKS[i - 4]
        const lit = t >= from
        // Emnet står stort i midten, mens det bliver sunget, og lander så på sin plads.
        const until = i < 3 ? SUNG[i + 1] : SUNG_END
        const big = i < 4 && lit ? 1 - easeInOut(ramp(t, until - 0.08, 0.3)) : 0
        const x = ((i % 4) - 1.5) * 300
        const y = (Math.floor(i / 4) - 0.5) * 300
        const pop = i < 4 ? mix(1, mix(0.5, 1, back(ramp(t, from, 0.16))), big) : 1 + 0.35 * hit(t, from, 0.3)
        const chase = t > DROP + 1 && chaseAt % 8 === i ? 0.12 : 0
        const thump = 0.15 * Math.max(...TIMING.ends.map((at) => hit(t, at, 0.3)))
        const size = mix(mix(0.45, 1, spread), 2.2, big) * pop + chase + thump
        at(g, (x * c - y * s) * spread * (1 - big), (x * s + y * c) * spread * (1 - big), size, turn, () => {
          g.globalAlpha = lit ? 1 : clamp(0.14 + 0.6 * roll)
          g.drawImage(tile(i), -BOX / 2, -BOX / 2, BOX, BOX)
          g.globalAlpha = 1
        })
      }
      // Det emne, der bliver sunget, tegnes øverst.
      const sung = t < SUNG_END + 0.3 ? SUNG.filter((at) => t >= at).length - 1 : -1
      TILES.forEach((_, i) => i !== sung && draw(i))
      if (sung >= 0) draw(sung)
    },
    TIMING,
  )
}
