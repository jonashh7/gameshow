import { easeOut } from 'motion/react'
import { Particles } from './Particles'
import { at, clamp, H, sprite, W, type G } from './roundIntros/draw'

const COLORS = ['#ff2bd6', '#00f0ff', '#ffe14d', '#a855f7', '#39ff88']
const PARTS = Array.from({ length: 110 }, (_, i) => {
  const angle = (i / 110) * Math.PI * 2 + (i % 5) * 0.13
  const dist = 450 + ((i * 97) % 600)
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.7, c: COLORS[i % 5], r: (i * 47) % 360, w: 10 + (i % 4) * 6, delay: (i % 10) * 0.03 }
})

function paint(g: G, t: number) {
  for (const p of PARTS) {
    const k = clamp((t - p.delay) / 3.6)
    if (k <= 0 || k >= 1) continue
    const e = easeOut(k)
    g.globalAlpha = k < 0.5 ? 1 : 1 - easeOut((k - 0.5) * 2)
    at(g, W / 2 + p.x * e, H / 2 + p.y + 500 * e, 1, (p.r * 4 * e * Math.PI) / 180, () =>
      sprite(g, `konfetti|${p.c}|${p.w}`, 60, 2, (q) => {
        q.shadowColor = p.c
        q.shadowBlur = 24
        q.fillStyle = p.c
        q.fillRect(-p.w / 2, -p.w * 0.225, p.w, p.w * 0.45)
      }),
    )
  }
  g.globalAlpha = 1
}

/** Neon-konfetti der eksploderer fra midten. */
export const Burst = () => <Particles seconds={4} paint={paint} className="top-1/2 left-1/2 h-[1080px] w-[1920px] -translate-1/2" />
