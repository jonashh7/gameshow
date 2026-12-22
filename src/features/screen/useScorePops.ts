import { useEffect, useRef, useState } from 'react'
import type { ScoreEvent, Team } from '../../core/types'

type Pop = { key: string; team: Team; delta: number }

/**
 * De nyeste pointhændelser, hver i et par sekunder.
 * Fortrydelser vises ikke, så en fejl kan rettes uden at det larmer på skærmen.
 */
export function useScorePops(teams: Team[], events: ScoreEvent[]): Pop[] {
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
  return pops.filter((p) => !undone.has(p.key))
}
