import { AnimatePresence, motion } from 'motion/react'
import type { ScoreEvent, Team } from '../../core/types'
import { TeamBadge } from './Scenes'
import { useScorePops } from './useScorePops'

/** Viser "Hold X +2" nederst på skærmen. Pointtavlen viser selv point ved holdene, så dér er den skjult. */
export function ScorePops({ teams, events, hidden, raised }: { teams: Team[]; events: ScoreEvent[]; hidden: boolean; raised: boolean }) {
  const visible = useScorePops(teams, events)
  if (hidden) return null

  return (
    <div className="pointer-events-none absolute inset-x-0 flex flex-col items-center gap-4" style={{ bottom: raised ? 140 : 60 }}>
      <AnimatePresence>
        {visible.map((p) => (
          <motion.div
            key={p.key}
            initial={{ opacity: 0, y: 60, scale: 0.6 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -40, scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            className="flex items-center gap-6 rounded-full border-2 bg-black/80 py-3 pr-12 pl-4"
            style={{ borderColor: p.team.color, boxShadow: `0 0 40px ${p.team.color}` }}
          >
            <TeamBadge team={p.team} size={84} />
            <span className="font-retro text-[52px] font-bold" style={{ color: p.team.color }}>
              {p.team.name}
            </span>
            <span className={`font-retro text-[72px] font-black ${p.delta > 0 ? 'text-neon-yellow' : 'text-red-400'}`}>
              {p.delta > 0 ? `+${p.delta}` : p.delta}
            </span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
