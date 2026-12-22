import { motion } from 'motion/react'
import { useMemo } from 'react'

/** Neon-konfetti der eksploderer fra midten. */
export function Burst() {
  const parts = useMemo(
    () =>
      Array.from({ length: 110 }, (_, i) => {
        const angle = (i / 110) * Math.PI * 2 + (i % 5) * 0.13
        const dist = 450 + ((i * 97) % 600)
        const colors = ['#ff2bd6', '#00f0ff', '#ffe14d', '#a855f7', '#39ff88']
        return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.7, c: colors[i % 5], r: (i * 47) % 360, w: 10 + (i % 4) * 6 }
      }),
    [],
  )
  return (
    <div className="pointer-events-none absolute top-1/2 left-1/2">
      {parts.map((p, i) => (
        <motion.div
          key={i}
          className="absolute"
          style={{ width: p.w, height: p.w * 0.45, background: p.c, boxShadow: `0 0 12px ${p.c}` }}
          initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
          animate={{ x: p.x, y: [p.y, p.y + 500], opacity: [1, 1, 0], rotate: p.r * 4 }}
          transition={{ duration: 3.6, ease: 'easeOut', delay: (i % 10) * 0.03 }}
        />
      ))}
    </div>
  )
}
