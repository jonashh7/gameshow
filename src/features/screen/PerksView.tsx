import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { Team } from '../../core/types'
import { powerupsOf, START_PERKS, WHEEL_FIELDS, type PowerupKind } from '../../core/wheel'
import { PowerupBanner } from './PowerupPop'
import { TeamBadge } from './Scenes'
import { powerUp } from './sound'

/** Så længe står banneret, så gæsterne kan nå at læse, hvad fordelen gør. */
const BANNER_MS = 4500

type Given = { id: number; team: Team; kind: PowerupKind }

/** Finder den fordel, et hold lige har fået, mens billedet er på skærmen. */
function useGiven(teams: Team[]): Given | null {
  const before = useRef<Map<string, number> | null>(null)
  const [given, setGiven] = useState<Given | null>(null)

  useEffect(() => {
    const all = teams.flatMap((team) => START_PERKS.map((kind) => ({ key: `${team.id}-${kind}`, team, kind, n: powerupsOf(team)[kind] })))
    const old = before.current
    before.current = new Map(all.map((a) => [a.key, a.n]))
    if (!old) return // fordele fra før vises ikke igen ved genindlæsning
    const fresh = all.find((a) => a.n > (old.get(a.key) ?? 0))
    if (fresh) {
      setGiven({ id: Date.now(), team: fresh.team, kind: fresh.kind })
      powerUp()
    } else if (all.some((a) => a.n < (old.get(a.key) ?? 0))) setGiven(null) // taget tilbage igen
  }, [teams])

  useEffect(() => {
    if (!given) return
    const timer = setTimeout(() => setGiven(null), BANNER_MS)
    return () => clearTimeout(timer)
  }, [given])
  return given
}

/** Før første runde: holdenes navne og billeder i stort format, og fordelene, hosten belønner dem med. */
export function PerksView({ teams }: { teams: Team[] }) {
  const given = useGiven(teams)
  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const n = Math.max(1, sorted.length)
  const cols = n <= 4 ? n : Math.ceil(n / 2)
  const rows = Math.ceil(n / cols)
  const colW = Math.min(800, Math.floor((1760 - (cols - 1) * 40) / cols))
  const badge = rows > 1 ? 190 : Math.min(440, colW - 20)
  const chip = rows > 1 ? 22 : n <= 2 ? 38 : 28

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div className="absolute inset-x-0 top-[50px] text-center">
        <h1 className="font-display text-[110px] leading-none neon-pink">Startfordele</h1>
        <p className="mt-5 font-retro text-[36px] font-bold tracking-[0.12em] text-white/90">For godt holdnavn og godt billede</p>
      </div>

      <div className="absolute inset-x-[80px] top-[250px] bottom-[40px] grid content-center justify-center gap-x-10 gap-y-6" style={{ gridTemplateColumns: `repeat(${cols}, ${colW}px)` }}>
        {sorted.map((t, i) => {
          const owned = powerupsOf(t)
          return (
            <motion.div
              key={t.id}
              className="flex min-w-0 flex-col items-center gap-4"
              initial={{ y: 700, rotate: i % 2 ? 8 : -8 }}
              animate={{ y: 0, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 15, delay: 0.2 + i * 0.15 }}
            >
              <div className="rounded-2xl" style={{ boxShadow: `0 0 80px ${t.color}` }}>
                <TeamBadge team={t} size={badge} />
              </div>
              <div
                className="max-w-full truncate font-retro leading-tight font-black text-white"
                // Orbitron er ca. 0,85 em bred pr. tegn.
                style={{ fontSize: Math.max(24, Math.min(rows > 1 ? 40 : 68, Math.floor(colW / (t.name.length * 0.85)))), textShadow: `0 0 12px ${t.color}, 0 0 36px ${t.color}` }}
              >
                {t.name}
              </div>
              {/* Pladsen er sat af på forhånd, så billederne ikke hopper, når et hold får noget. */}
              <div className="flex flex-wrap content-start justify-center gap-3" style={{ minHeight: chip * (rows > 1 ? 2 : 4.4) }}>
                <AnimatePresence>
                  {START_PERKS.filter((k) => owned[k] > 0).map((k) => (
                    <motion.div
                      key={k}
                      className="rounded-full border-4 bg-black/80 px-[0.7em] py-[0.15em] font-retro font-black whitespace-nowrap"
                      style={{ fontSize: chip, color: WHEEL_FIELDS[k].color, borderColor: WHEEL_FIELDS[k].color }}
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                    >
                      {WHEEL_FIELDS[k].icon} {WHEEL_FIELDS[k].name}
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </motion.div>
          )
        })}
      </div>

      <AnimatePresence>{given && <PowerupBanner key={given.id} team={given.team} kind={given.kind} verb="FÅR" explain />}</AnimatePresence>
    </motion.div>
  )
}
