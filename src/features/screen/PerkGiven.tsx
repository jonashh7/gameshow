import { AnimatePresence } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { Team } from '../../core/types'
import { powerupsOf, START_PERKS, type PowerupKind } from '../../core/wheel'
import { PowerupBanner } from './PowerupPop'
import { powerUp } from './sound'

/** Så længe står banneret, så gæsterne kan nå at læse, hvad fordelen gør. */
const BANNER_MS = 4500

/** Stort banner på spillepladen og i Kort sagt, når hosten giver et hold en fordel. Med `hidden` viger det, f.eks. når uret går i gang. Bagefter står den på holdets plads i pointbjælken. */
export function PerkGiven({ teams, hidden = false }: { teams: Team[]; hidden?: boolean }) {
  const before = useRef<Map<string, number> | null>(null)
  const [given, setGiven] = useState<{ id: number; team: Team; kind: PowerupKind } | null>(null)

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
    const timer = setTimeout(() => setGiven(null), hidden ? 0 : BANNER_MS)
    return () => clearTimeout(timer)
  }, [given, hidden])

  return <AnimatePresence>{given && !hidden && <PowerupBanner key={given.id} team={given.team} kind={given.kind} verb="FÅR" explain />}</AnimatePresence>
}
