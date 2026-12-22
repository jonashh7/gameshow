import { motion } from 'motion/react'
import { Fragment, type ReactNode } from 'react'
import type { Team } from '../../core/types'
import { TeamBadge } from './Scenes'

/** Slutskærmen i introen: holdene brager ind fra hver sin side med VS imellem og titlen øverst. */
export function FaceOff({ teams, title, showTitle }: { teams: Team[]; title: ReactNode; showTitle: boolean }) {
  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const n = sorted.length
  const versus = n >= 2 && n <= 4 // flere hold står i to rækker uden VS
  const cols = n > 4 ? Math.ceil(n / 2) : Math.max(1, n)
  const badge = n <= 2 ? 400 : n === 3 ? 330 : n === 4 ? 270 : 180
  const width = n <= 2 ? 720 : Math.floor((1760 - (cols - 1) * (versus ? 130 : 40)) / cols)

  return (
    <div className="absolute inset-0">
      {n === 2 &&
        sorted.map((t, i) => (
          <motion.div
            key={t.id}
            className="absolute inset-y-0 w-1/2"
            style={{ [i ? 'right' : 'left']: 0, background: `linear-gradient(to ${i ? 'left' : 'right'}, ${t.color}88, transparent)` }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: i * 0.45, duration: 0.2 }}
          />
        ))}

      {showTitle && (
        <motion.div
          className="absolute inset-x-[80px] top-[45px] flex h-[270px] items-center justify-center text-center"
          initial={{ scale: 2.6, opacity: 0 }}
          animate={n === 0 ? { scale: 1, opacity: 1, y: 330 } : { scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: 'easeOut' }}
        >
          {title}
        </motion.div>
      )}

      <div className={`absolute inset-x-[80px] top-[325px] bottom-[135px] flex flex-wrap content-center items-center justify-center ${versus ? '' : 'gap-x-10 gap-y-6'}`}>
        {sorted.map((t, i) => {
          const fromLeft = i < n / 2
          return (
            <Fragment key={t.id}>
              {versus && i > 0 && (
                <motion.div
                  className="flex shrink-0 justify-center font-retro font-black text-neon-yellow italic"
                  style={{ width: n === 2 ? 280 : 130, fontSize: n === 2 ? 170 : 72, textShadow: '0 0 30px #ffe14d, 0 0 80px #ff8a3d' }}
                  initial={{ scale: 6, opacity: 0, rotate: -25 }}
                  animate={{ scale: 1, opacity: 1, rotate: -6 }}
                  transition={{ delay: n * 0.45, duration: 0.3, ease: 'easeIn' }}
                >
                  VS
                </motion.div>
              )}
              <motion.div
                className="flex shrink-0 flex-col items-center gap-6"
                style={{ width }}
                initial={{ x: fromLeft ? -1400 : 1400, rotate: fromLeft ? -20 : 20 }}
                animate={{ x: 0, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 210, damping: 19, delay: i * (n > 4 ? 0.15 : 0.45) }}
              >
                <div className="rounded-2xl" style={{ boxShadow: `0 0 90px ${t.color}` }}>
                  <TeamBadge team={t} size={badge} />
                </div>
                <div
                  className="max-w-full truncate font-retro leading-tight font-black text-white"
                  // Orbitron er ca. 0,85 em bred pr. tegn.
                  style={{
                    fontSize: Math.max(24, Math.min(n <= 2 ? 80 : 50, Math.floor(width / (t.name.length * 0.85)))),
                    textShadow: `0 0 12px ${t.color}, 0 0 36px ${t.color}`,
                  }}
                >
                  {t.name}
                </div>
              </motion.div>
            </Fragment>
          )
        })}
      </div>
    </div>
  )
}
