import { useEffect, useRef } from 'react'
import { bang } from './sound'

type Spark = { x: number; y: number; vx: number; vy: number; life: number; max: number; color: string }
type Paper = { x: number; y: number; vy: number; sway: number; spin: number; w: number; color: string }

const NEON = ['#ff2bd6', '#00f0ff', '#ffe14d', '#a855f7', '#39ff88']
const W = 1920
const H = 1080

/** Fyrværkeri og faldende konfetti på ét canvas. Tæt i starten, roligere bagefter. */
export function Fireworks({ colors, sound }: { colors: string[]; sound: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const palette = colors.join()

  useEffect(() => {
    const g = ref.current?.getContext('2d')
    if (!g) return
    const all = [...palette.split(','), ...palette.split(','), ...NEON] // holdets farve oftest
    const pick = () => all[Math.floor(Math.random() * all.length)]
    const rnd = (a: number, b: number) => a + Math.random() * (b - a)
    let sparks: Spark[] = []
    const papers: Paper[] = Array.from({ length: 130 }, () => ({ x: rnd(0, W), y: rnd(-H, 0), vy: rnd(160, 340), sway: rnd(0, 6), spin: rnd(2, 7), w: rnd(12, 26), color: pick() }))
    const begin = performance.now()
    let last = begin
    let next = begin
    let raf = 0

    const explode = () => {
      const x = rnd(150, W - 150)
      const y = rnd(90, 520)
      const color = pick()
      for (let i = 0; i < 80; i++) {
        const a = rnd(0, Math.PI * 2)
        const v = rnd(120, 560)
        const max = rnd(0.9, 1.7)
        sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: max, max, color: i % 6 ? color : '#ffffff' })
      }
    }

    const frame = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      const age = (now - begin) / 1000
      last = now
      if (now >= next) {
        explode()
        if (age < 1) explode()
        if (sound && age < 14) bang()
        next = now + (age < 20 ? rnd(280, 750) : rnd(1400, 2600))
      }
      g.clearRect(0, 0, W, H)
      g.globalCompositeOperation = 'lighter'
      sparks = sparks.filter((s) => (s.life -= dt) > 0)
      for (const s of sparks) {
        s.vx *= 1 - 1.3 * dt
        s.vy = s.vy * (1 - 1.3 * dt) + 260 * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        g.globalAlpha = s.life / s.max
        g.strokeStyle = s.color
        g.lineWidth = 5
        g.beginPath()
        g.moveTo(s.x, s.y)
        g.lineTo(s.x - s.vx * 0.05, s.y - s.vy * 0.05)
        g.stroke()
      }
      g.globalCompositeOperation = 'source-over'
      g.globalAlpha = 1
      for (const p of papers) {
        p.y += p.vy * dt
        if (p.y > H + 30) {
          p.y = -30
          p.x = rnd(0, W)
        }
        g.fillStyle = p.color
        g.save()
        g.translate(p.x + Math.sin(age * 2 + p.sway) * 40, p.y)
        g.rotate(age * p.spin * 0.6)
        g.scale(1, Math.cos(age * p.spin))
        g.fillRect(-p.w / 2, -p.w / 4, p.w, p.w / 2)
        g.restore()
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [palette, sound])

  return <canvas ref={ref} width={W} height={H} className="pointer-events-none absolute inset-0" />
}
