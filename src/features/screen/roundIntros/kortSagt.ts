import { at, back, type G, neon, ramp, TAU } from './draw'
import { BEAT, NAME, scene } from './stage'

const ORANGE = '#ff8a3d'

/** Kort sagt: et neonstopur, der tikker én omgang rundt på de to takter. */
export function drawKortSagt(g: G, t: number, title: string) {
  scene(g, t, title, ORANGE, () => {
    // Viseren hopper et ottendedelsslag ad gangen. Bagefter tikker den roligt videre.
    const steps = t / (BEAT / 2)
    const jump = Math.floor(steps) + back(Math.min(1, (steps % 1) * 2.5))
    const lap = t < NAME ? Math.min(1, jump / 16) : (jump - 16) / 32
    const shiver = t < NAME ? Math.sin(t * 70) * 0.05 * ramp(t, NAME - 2 * BEAT, 2 * BEAT) : 0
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
      g.arc(0, 0, 290, from, from + (t < NAME ? lap : 1) * TAU)
      g.fill()
      neon(g, ORANGE, 20, 1, () => g.arc(0, 0, 320, 0, TAU))
      neon(g, ORANGE, 18, 1, () => {
        g.roundRect(-52, -424, 104, 52, 14)
        g.moveTo(0, -370)
        g.lineTo(0, -330)
        g.moveTo(246, -300)
        g.lineTo(290, -256)
      })
      for (let i = 0; i < 12; i++) at(g, 0, 0, 1, (i / 12) * TAU, () => neon(g, '#ffe14d', i % 3 ? 7 : 12, t < NAME && i / 12 > lap ? 0.15 : 1, () => {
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
  })
}
