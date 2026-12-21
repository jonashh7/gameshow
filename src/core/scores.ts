import type { ScoreEvent, Team } from './types'

export function scoreFor(events: ScoreEvent[], teamId: string): number {
  let sum = 0
  for (const e of events) if (e.teamId === teamId) sum += e.delta
  return sum
}

export function scoresByTeam(teams: Team[], events: ScoreEvent[]): Map<string, number> {
  const m = new Map<string, number>(teams.map((t) => [t.id, 0]))
  for (const e of events) if (m.has(e.teamId)) m.set(e.teamId, m.get(e.teamId)! + e.delta)
  return m
}

/** Seneste hændelse der kan fortrydes: ikke selv en fortrydelse og ikke allerede fortrudt. */
export function lastUndoable(events: ScoreEvent[]): ScoreEvent | null {
  const undone = new Set(events.filter((e) => e.undoOf).map((e) => e.undoOf))
  for (let i = events.length - 1; i >= 0; i--) {
    const e = events[i]
    if (!e.undoOf && !undone.has(e.id)) return e
  }
  return null
}

export function isUndone(events: ScoreEvent[], id: string): boolean {
  return events.some((e) => e.undoOf === id)
}

export type Standing = { team: Team; score: number; rank: number }

/** Sorteret stilling. Lige point giver samme placering. */
export function standings(teams: Team[], events: ScoreEvent[]): Standing[] {
  const scores = scoresByTeam(teams, events)
  const sorted = [...teams].sort((a, b) => scores.get(b.id)! - scores.get(a.id)! || a.sort - b.sort)
  let rank = 0
  let prev: number | null = null
  return sorted.map((team, i) => {
    const score = scores.get(team.id)!
    if (score !== prev) rank = i + 1
    prev = score
    return { team, score, rank }
  })
}
