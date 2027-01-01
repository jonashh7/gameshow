import type { ScoreEvent, Team } from './types'

/** id er pointhændelsen, der gav holdet føringen. */
export type LeadChange = { id: string; at: number; from: Team; to: Team; score: number }

/**
 * Det seneste skift i føringen, hvis det nye førerhold stadig fører alene. Ellers null.
 * Den første føring i spillet er ikke et skift, og det er det heller ikke at komme foran igen efter pointlighed.
 * Fortrudte point regnes, som om de aldrig var givet.
 */
export const leadChange = (teams: Team[], events: ScoreEvent[]): LeadChange | null => follow(teams, events).change

/** Mesteren: holdet, der fører, eller som senest førte alene. Står det lige, beholder mesteren bæltet, som i boksning. null = ingen har ført endnu. */
export const champion = (teams: Team[], events: ScoreEvent[]): Team | null => follow(teams, events).holder

function follow(teams: Team[], events: ScoreEvent[]): { holder: Team | null; change: LeadChange | null } {
  const undone = new Set(events.map((e) => e.undoOf).filter(Boolean))
  const scores = new Map(teams.map((t) => [t.id, 0]))
  let holder: Team | null = null
  let change: LeadChange | null = null
  let alone: Team | null = null
  for (const e of events) {
    const old = scores.get(e.teamId)
    if (old === undefined || e.undoOf || undone.has(e.id)) continue
    scores.set(e.teamId, old + e.delta)
    const top = Math.max(...scores.values())
    const leaders = teams.filter((t) => scores.get(t.id) === top)
    alone = leaders.length === 1 && teams.length > 1 ? leaders[0] : null
    if (!alone || alone.id === holder?.id) continue
    if (holder) change = { id: e.id, at: Date.parse(e.createdAt), from: holder, to: alone, score: 0 }
    holder = alone
  }
  return { holder, change: change && alone ? { ...change, score: scores.get(alone.id)! } : null }
}
