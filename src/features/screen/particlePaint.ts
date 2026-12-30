import { easeIn, easeOut } from 'motion/react'
import { at, clamp, H, rnd, sprite, W, type G } from './roundIntros/draw'

const COLORS = ['#ff2bd6', '#00f0ff', '#ffe14d', '#a855f7', '#39ff88']
const PARTS = Array.from({ length: 80 }, (_, i) => {
  const angle = (i / 80) * Math.PI * 2 + (i % 5) * 0.13
  const dist = 450 + ((i * 97) % 600)
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.7, c: COLORS[i % 5], r: (i * 47) % 360, w: 10 + (i % 4) * 6, delay: (i % 10) * 0.03 }
})

/** Neon-konfetti, der eksploderer fra midten. */
export function paintBurst(g: G, t: number) {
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

const COINS = 22

/** Guldmønter, der sprøjter op fra `from` og falder ned igen. */
export function paintCoins(g: G, t: number, from: { x: number; y: number }) {
  for (let i = 0; i < COINS; i++) {
    const k = t / 1.9
    if (k >= 1) return
    const x = (rnd(i) - 0.5) * 2100
    const up = 280 + rnd(i + 50) * 420
    const size = 54 + (i % 4) * 14
    const y = k < 0.35 ? -up * easeOut(k / 0.35) : -up + (1100 + up) * easeIn((k - 0.35) / 0.65)
    const own = clamp((t - (i % 6) * 0.03) / (1.9 + (i % 5) * 0.12))
    const grow = 0.3 + 0.7 * easeOut(own)
    at(g, from.x + x * k + size / 2, from.y + y + size / 2, [grow * Math.cos(own * 4 * Math.PI), grow], 0, () =>
      sprite(g, `mønt|${size}`, size + 4, 2, (q) => {
        const gold = q.createRadialGradient(-size * 0.15, -size * 0.2, 0, -size * 0.15, -size * 0.2, size * 0.95)
        gold.addColorStop(0, '#fff7c2')
        gold.addColorStop(0.55, '#ffd700')
        gold.addColorStop(1, '#f59e0b')
        q.fillStyle = gold
        q.strokeStyle = '#b45309'
        q.lineWidth = 6
        q.beginPath()
        q.arc(0, 0, size / 2 - 3, 0, 7)
        q.fill()
        q.stroke()
        q.fillStyle = '#b45309'
        q.font = `900 ${size * 0.5}px Inter, system-ui, sans-serif`
        q.textAlign = 'center'
        q.textBaseline = 'middle'
        q.fillText('★', 0, 2)
      }),
    )
  }
}
