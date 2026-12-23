import { at, back, CYAN, easeIn, easeInOut, type G, hit, mix, neon, PINK, PURPLE, ramp, YELLOW } from './draw'
import { BEAT, NAME, scene } from './stage'

const COLORS = [CYAN, PINK, YELLOW, PURPLE, PURPLE, CYAN, PINK, YELLOW]

/** Fri kategori: pladens otte felter tændes ét for ét, samler sig i midten og springer ud igen. */
export function drawFriKategori(g: G, t: number, title: string) {
  scene(g, t, title, CYAN, () => {
    const gather = easeIn(ramp(t, NAME - 1.5 * BEAT, 1.4 * BEAT))
    const out = back(ramp(t, NAME, 0.4))
    const spread = t < NAME ? 1 - gather : out
    COLORS.forEach((color, i) => {
      // Ét felt på hvert halve slag
      const from = i * BEAT * 0.75
      const lit = t >= from
      const x = ((i % 4) - 1.5) * 300
      const y = (Math.floor(i / 4) - 0.5) * 300
      const turn = t < NAME ? easeInOut(gather) * 3.2 : 0
      const [c, s] = [Math.cos(turn), Math.sin(turn)]
      // Efter navnet løber et lys hen over felterne.
      const chase = t > NAME + 1 && Math.floor(t / BEAT) % 8 === i ? 0.12 : 0
      const scale = mix(0.45, 1, spread) * (1 + 0.25 * hit(t, from, 0.3) + chase)
      at(g, (x * c - y * s) * spread, (x * s + y * c) * spread, scale, turn, () => {
        g.fillStyle = lit ? `${color}38` : '#0b042099'
        g.beginPath()
        g.roundRect(-118, -118, 236, 236, 34)
        g.fill()
        neon(g, color, 15, lit ? 1 : 0.06, () => g.roundRect(-118, -118, 236, 236, 34))
      })
    })
  })
}
