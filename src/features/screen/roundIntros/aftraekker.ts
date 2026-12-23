import { at, clamp, easeIn, type G, hit, mix, neon, ramp, TAU } from './draw'
import { BEAT, END, NAME, scene } from './stage'

const RED = '#ff3040'

/** Hurtig på aftrækkeren: den røde knap fra åbningen lader op, og på slaget bliver der trykket. */
export function drawAftraekker(g: G, t: number, title: string) {
  scene(g, t, title, RED, () => {
    const charge = ramp(t, 0, NAME)
    // Ringe, der trækker sig sammen om knappen, én pr. slag
    if (t < NAME)
      for (let i = 0; i < 3; i++) {
        const k = ((t / BEAT + i) % 3) / 3
        g.globalAlpha = clamp(k * 1.6) * (0.4 + 0.6 * charge)
        neon(g, RED, 12, 1, () => g.ellipse(0, 60, mix(980, 330, k), mix(560, 170, k), 0, 0, TAU))
        g.globalAlpha = 1
      }
    const shiver = t < NAME ? Math.sin(t * 80) * 9 * easeIn(charge) : 0
    // Løftes lidt før slaget, hamres i bund og fjedrer op igen
    const press = Math.max(hit(t, NAME, 0.55), 0.8 * hit(t, END, 0.45)) - 0.18 * easeIn(ramp(t, NAME - BEAT, BEAT)) * (t < NAME ? 1 : 0)
    at(g, shiver, 40, 1.12, 0, () => {
      // Sokkel
      g.fillStyle = '#1d0b33'
      g.beginPath()
      g.ellipse(0, 175, 390, 120, 0, 0, TAU)
      g.fill()
      neon(g, '#a855f7', 13, 1, () => g.ellipse(0, 175, 390, 120, 0, 0, TAU))
      g.fillStyle = '#3a1a5c'
      g.beginPath()
      g.ellipse(0, 140, 318, 92, 0, 0, TAU)
      g.fill()
      // Knappen
      const top = -170 + press * 170
      const dome = g.createRadialGradient(-90, top + 70, 20, 0, top + 190, 380)
      dome.addColorStop(0, '#ff9a9f')
      dome.addColorStop(0.28, '#ff2438')
      dome.addColorStop(1, '#8a0018')
      const shape = () => {
        g.moveTo(-262, 130)
        g.bezierCurveTo(-262, top - 30, 262, top - 30, 262, 130)
        g.bezierCurveTo(200, 208, -200, 208, -262, 130)
      }
      neon(g, RED, 14, 0.35 + 0.65 * Math.max(charge, hit(t, NAME, 1)), shape)
      g.fillStyle = dome
      g.beginPath()
      shape()
      g.fill()
      g.fillStyle = '#ffffff99'
      g.beginPath()
      g.ellipse(-105, mix(8, 75, clamp(press)), 52, 22, -0.5, 0, TAU)
      g.fill()
    })
  })
}
