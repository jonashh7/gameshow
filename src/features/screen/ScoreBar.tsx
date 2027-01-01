import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import { champion } from '../../core/lead'
import { standings } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { POWERUP_KINDS, powerupsOf, WHEEL_FIELDS } from '../../core/wheel'
import { Belt } from './Belt'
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

/** Holdets ubrugte fordele, så alle kan huske, at de har dem. Med to hold er der plads til navnene. */
function Perks({ team, labels, tight }: { team: Team; labels: boolean; tight: boolean }) {
  const owned = powerupsOf(team)
  const kinds = POWERUP_KINDS.filter((k) => owned[k] > 0)
  if (kinds.length === 0) return null
  return (
    <div className={`flex ${tight ? 'gap-0.5' : 'gap-2'}`}>
      <AnimatePresence initial={false}>
        {kinds.map((k) => (
          <motion.span
            key={k}
            className={`rounded-full border-2 bg-black/70 font-sans font-extrabold whitespace-nowrap ${labels ? 'px-3 text-[22px] leading-[30px]' : tight ? 'px-1 text-[20px] leading-[28px]' : 'px-1.5 text-[24px] leading-[30px]'}`}
            style={{ color: WHEEL_FIELDS[k].color, borderColor: WHEEL_FIELDS[k].color }}
            initial={{ scale: 0 }}
            animate={{ scale: [0, 1.6, 1], boxShadow: [`0 0 40px 12px ${WHEEL_FIELDS[k].color}`, `0 0 40px 12px ${WHEEL_FIELDS[k].color}`, `0 0 8px 0px ${WHEEL_FIELDS[k].color}`] }}
            exit={{ scale: 0 }}
            transition={{ duration: 0.9 }}
          >
            {WHEEL_FIELDS[k].icon}
            {labels && ` ${WHEEL_FIELDS[k].name}`}
            {owned[k] > 1 && ` ×${owned[k]}`}
          </motion.span>
        ))}
      </AnimatePresence>
    </div>
  )
}

/** Med `secret` står der et spørgsmålstegn ved alle hold, og intet andet på bjælken afslører, hvem der fører. */
export function ScoreBar({ teams, events, secret = false, belt = false }: { teams: Team[]; events: ScoreEvent[]; secret?: boolean; /** Body Slam-udgaven: mesteren har bæltet på. */ belt?: boolean }) {
  const rows = standings(teams, events)
  const leaders = rows.filter((r) => r.rank === 1)
  const leaderId = !secret && leaders.length === 1 && rows.length > 1 ? leaders[0].team.id : null
  const holder = belt && !secret ? champion(teams, events)?.id : undefined
  const many = teams.length > 4
  return (
    <motion.div
      className="absolute inset-x-0 bottom-0 flex gap-4 px-6 pb-4"
      // Eget lag: ellers kan Chrome tegne baggrundens gitter hen over bjælken.
      style={{ height: BAR_H, willChange: 'transform' }}
      initial={{ y: BAR_H }}
      animate={{ y: 0 }}
      exit={{ y: BAR_H }}
      transition={{ type: 'spring', stiffness: 160, damping: 22 }}
      data-score-bar
    >
      {[...teams]
        .sort((a, b) => a.sort - b.sort)
        .map((team) => {
          const score = secret ? '?' : (rows.find((r) => r.team.id === team.id)?.score ?? 0)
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
              <div className="flex min-w-0 flex-1 flex-col justify-center gap-1">
                <span className={`truncate font-retro leading-tight font-bold text-white ${many ? 'text-[24px]' : 'text-[36px]'}`}>{team.name}</span>
                <Perks team={team} labels={teams.length <= 2} tight={many} />
              </div>
              {team.id === holder && (
                <motion.div className="shrink-0" initial={{ scale: 2.4, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 15 }} data-holder>
                  <Belt width={many ? 84 : teams.length > 2 ? 130 : 190} />
                </motion.div>
              )}
              <motion.span
                key={score}
                className={`shrink-0 font-sans leading-none font-black tabular-nums ${many ? 'text-[60px]' : 'text-[88px]'} ${score !== '?' && score < 0 ? 'text-red-400' : 'text-neon-yellow'}`}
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
