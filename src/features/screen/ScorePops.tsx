import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { ScoreEvent, Team } from '../../core/types'
import { TeamBadge } from './Scenes'

type Pop = { key: string; team: Team; delta: number }

/**
 * Viser "Hold X +2" i et par sekunder, når der kommer nye pointhændelser.
 * Fortrydelser vises ikke, så en fejl kan rettes uden at det larmer på skærmen.
 */
export function ScorePops({ teams, events }: { teams: Team[]; events: ScoreEvent[] }) {
  const seen = useRef<Set<string> | null>(null)
  const [pops, setPops] = useState<Pop[]>([])
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  useEffect(() => {
    if (seen.current === null) {
      // Første indlæsning: vis ikke gamle hændelser.
      seen.current = new Set(events.map((e) => e.id))
      return
    }
    const fresh = events.filter((e) => !seen.current!.has(e.id))
    for (const e of events) seen.current.add(e.id)
    const newPops = fresh
      .filter((e) => !e.undoOf && e.delta !== 0)
      .map((e) => ({ key: e.id, team: teams.find((t) => t.id === e.teamId), delta: e.delta }))
      .filter((p): p is Pop => !!p.team)
    if (newPops.length === 0) return
    setPops((p) => [...p, ...newPops].slice(-4))
    const ids = newPops.map((p) => p.key)
    timers.current.push(setTimeout(() => setPops((p) => p.filter((x) => !ids.includes(x.key))), 2600))
  }, [events, teams])

  // Fjern pop'en igen, hvis hændelsen blev fortrudt.
  const undone = new Set(events.map((e) => e.undoOf).filter(Boolean))
  const visible = pops.filter((p) => !undone.has(p.key))

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-[60px] flex flex-col items-center gap-4">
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
