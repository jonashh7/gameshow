import { AnimatePresence, motion } from 'motion/react'
import { standings } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { AnimatedNumber } from './AnimatedNumber'

export function WaitingScene({ title, subtitle }: { title: string; subtitle: string }) {
  // Titlen fylder højst to linjer; skriftstørrelsen tilpasses længden.
  const perLine = Math.max(8, Math.ceil(title.length / (title.length > 14 ? 2 : 1)))
  const size = Math.min(150, Math.floor(1700 / (perLine * 0.9)))
  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-sun" />
        <div className="synth-grid" />
      </div>
      <div className="absolute inset-x-[110px] top-[90px] flex flex-col items-center gap-8 text-center">
        <div className="font-retro text-[44px] font-black tracking-[0.5em] neon-cyan">GAMESHOW</div>
        <motion.h1
          className="font-display leading-[1.1] neon-pink"
          style={{ fontSize: size }}
          animate={{ opacity: [1, 0.82, 1, 0.95, 1] }}
          transition={{ duration: 3, repeat: Infinity }}
        >
          {title}
        </motion.h1>
        {subtitle && <div className="font-retro text-[56px] font-bold italic neon-cyan">{subtitle}</div>}
      </div>
      <motion.div
        className="absolute inset-x-0 bottom-[70px] text-center font-retro text-[40px] tracking-[0.4em] text-white/85"
        animate={{ opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 2.4, repeat: Infinity }}
      >
        SHOWET STARTER SNART
      </motion.div>
    </div>
  )
}

export function PauseScene() {
  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-grid" />
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-8">
        <div className="font-display text-[220px] leading-none neon-cyan">PAUSE</div>
        <div className="font-retro text-[40px] tracking-[0.4em] text-white/80">VI ER SNART TILBAGE</div>
      </div>
    </div>
  )
}

export function ScoreboardScene({ teams, events }: { teams: Team[]; events: ScoreEvent[] }) {
  const rows = standings(teams, events)
  const max = Math.max(1, ...rows.map((r) => r.score))
  const rowH = Math.min(150, Math.floor(760 / Math.max(rows.length, 1)) - 16)

  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-grid opacity-40" />
      </div>
      <div className="absolute inset-x-0 top-[50px] text-center font-display text-[110px] leading-none neon-pink">
        STILLING
      </div>
      <div className="absolute inset-x-[140px] top-[230px] flex flex-col gap-4">
        {rows.length === 0 && (
          <div className="text-center font-retro text-[44px] text-white/60">Ingen hold endnu</div>
        )}
        <AnimatePresence>
          {rows.map(({ team, score, rank }) => (
            <motion.div
              key={team.id}
              layout
              initial={{ opacity: 0, x: -80 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 80 }}
              transition={{ type: 'spring', stiffness: 160, damping: 22 }}
              className="relative flex items-center gap-8 rounded-3xl border-2 bg-black/55 px-8"
              style={{ height: rowH, borderColor: team.color, boxShadow: `0 0 28px ${team.color}66` }}
            >
              <div className="w-[70px] font-retro text-[56px] font-black text-white/70">{rank}</div>
              <TeamBadge team={team} size={rowH - 30} />
              <div className="relative flex-1">
                <div className="mb-2 font-retro text-[50px] font-bold leading-none" style={{ color: team.color }}>
                  {team.name}
                </div>
                <div className="h-4 w-full overflow-hidden rounded-full bg-white/10">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ background: team.color, boxShadow: `0 0 18px ${team.color}` }}
                    animate={{ width: `${Math.max(0, (score / max) * 100)}%` }}
                    transition={{ type: 'spring', stiffness: 90, damping: 18 }}
                  />
                </div>
              </div>
              <div className="w-[220px] text-right font-retro text-[96px] font-black leading-none text-white">
                <AnimatedNumber value={score} />
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

export function TeamBadge({ team, size }: { team: Team; size: number }) {
  if (team.photoUrl) {
    return (
      <img
        src={team.photoUrl}
        alt=""
        className="shrink-0 rounded-2xl object-cover"
        style={{ width: size, height: size, border: `3px solid ${team.color}` }}
      />
    )
  }
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-2xl font-retro font-black text-black"
      style={{ width: size, height: size, background: team.color, fontSize: size * 0.5 }}
    >
      {team.name.trim().charAt(0).toUpperCase() || '?'}
    </div>
  )
}
