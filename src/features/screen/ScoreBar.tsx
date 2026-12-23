import { motion } from 'motion/react'
import type { ReactNode } from 'react'
import { standings } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { TeamBadge } from './Scenes'
import { STAGE_H } from './Stage'

export const BAR_H = 116

/** Gør indholdet lidt mindre, så pointbjælken får sin egen plads nederst. */
export function AboveScoreBar({ children }: { children: ReactNode }) {
  return (
    <div className="absolute inset-0 origin-top" style={{ transform: `scale(${(STAGE_H - BAR_H) / STAGE_H})` }}>
      {children}
    </div>
  )
}

export function ScoreBar({ teams, events }: { teams: Team[]; events: ScoreEvent[] }) {
  const rows = standings(teams, events)
  const leaders = rows.filter((r) => r.rank === 1)
  const leaderId = leaders.length === 1 && rows.length > 1 ? leaders[0].team.id : null
  const many = teams.length > 4
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 flex gap-4 px-6 pb-4"
      style={{ height: BAR_H }}
      initial={{ y: BAR_H }}
      animate={{ y: 0 }}
      exit={{ y: BAR_H }}
      transition={{ type: 'spring', stiffness: 160, damping: 22 }}
      data-score-bar
    >
      {[...teams]
        .sort((a, b) => a.sort - b.sort)
        .map((team) => {
          const score = rows.find((r) => r.team.id === team.id)?.score ?? 0
          const leads = team.id === leaderId
          return (
            <div
              key={team.id}
              className={`flex min-w-0 flex-1 items-center rounded-2xl border-4 ${many ? 'gap-2 px-3' : 'gap-5 px-5'}`}
              style={{
                borderColor: team.color,
                background: `linear-gradient(90deg, ${team.color}55, #0b0614f2 75%)`,
                boxShadow: leads ? `0 0 34px ${team.color}` : 'none',
              }}
            >
              {!many && <TeamBadge team={team} size={70} />}
              <span className={`min-w-0 flex-1 truncate font-retro font-bold text-white ${many ? 'text-[24px]' : 'text-[40px]'}`}>{team.name}</span>
              <motion.span
                key={score}
                className={`shrink-0 font-sans leading-none font-black tabular-nums ${many ? 'text-[60px]' : 'text-[88px]'} ${score < 0 ? 'text-red-400' : 'text-neon-yellow'}`}
                initial={{ scale: 1.6 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 12 }}
              >
                {score}
              </motion.span>
            </div>
          )
        })}
    </motion.div>
  )
}
