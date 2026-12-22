import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { Team } from '../../core/types'
import { powerupsOf, WHEEL_FIELDS, type PowerupKind } from '../../core/wheel'
import { TeamBadge } from './Scenes'
import { powerUp } from './sound'

/** Stort banner, når et hold bruger en power-up. */
export function PowerupPop({ teams, hidden }: { teams: Team[]; hidden: boolean }) {
  const seen = useRef<Set<string> | null>(null)
  const [pop, setPop] = useState<{ id: string; team: Team; kind: PowerupKind } | null>(null)

  useEffect(() => {
    const used = teams.flatMap((team) => {
      const u = powerupsOf(team).used
      return u ? [{ ...u, team }] : []
    })
    const first = seen.current === null
    const fresh = used.find((u) => !seen.current?.has(u.id))
    seen.current = new Set([...(seen.current ?? []), ...used.map((u) => u.id)])
    if (first || !fresh || hidden) return // gamle power-ups vises ikke ved indlæsning
    setPop(fresh)
    powerUp()
  }, [teams, hidden])

  useEffect(() => {
    if (!pop) return
    const timer = setTimeout(() => setPop(null), 3200)
    return () => clearTimeout(timer)
  }, [pop])

  return (
    <AnimatePresence>
      {pop && !hidden && (
        <motion.div
          key={pop.id}
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/60"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
        >
          <motion.div
            className="flex max-w-[1700px] items-center gap-12 rounded-[40px] border-8 bg-black/90 px-16 py-12"
            style={{ borderColor: pop.team.color, boxShadow: `0 0 120px ${pop.team.color}` }}
            initial={{ scale: 0.2, rotate: -8 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 220, damping: 14 }}
          >
            <TeamBadge team={pop.team} size={240} />
            <div className="min-w-0 font-retro font-black">
              <div className="truncate text-[56px]" style={{ color: pop.team.color }}>
                {pop.team.name}
              </div>
              <div className="text-[36px] text-white/70">BRUGER</div>
              <div className="text-[92px] leading-tight whitespace-nowrap" style={{ color: WHEEL_FIELDS[pop.kind].color }}>
                {WHEEL_FIELDS[pop.kind].icon} {WHEEL_FIELDS[pop.kind].name}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
