import type { Question, Round } from './content'
import type { ScoreEvent } from './types'
import { WHEEL_NAME } from './wheel'

/** Mesterbæltet i Body Slam-udgaven: hvert spørgsmål i runden er en kamp, og nogle har ledetråde, der læses op. Holdet, der sidst vandt en kamp, har bæltet, og det giver et ekstra point til sidst. */

/** Er titlen en Body Slam-udgave, får skærmen wrestling-grafik: ringklokke, body slam ved ny føring, masker og mesterbælte. */
export const isWrestling = (title: string) => /body\s*slam/i.test(title)

export const hasBelt = (r: Round) => r.config.introVideo === 'baelte'

export const BELT_REASON = 'Mesterbæltet'
export const BELT_POINTS = 1

/** Point for et rigtigt svar efter første, anden og tredje ledetråd. */
const CLUE_POINTS = [3, 2, 1]

/** Hvad er kampen værd lige nu? Før første ledetråd er den det samme værd som ved den. Uden ledetråde gælder spørgsmålets egne point. */
export function cluePoints(q: Question, r: Round, step: number): number | undefined {
  if (!hasBelt(r) || q.clues.length === 0) return undefined
  return CLUE_POINTS[Math.min(Math.max(0, step - 1), CLUE_POINTS.length - 1)]
}

const since = (events: ScoreEvent[], from: number) => {
  const undone = new Set(events.map((e) => e.undoOf))
  return events.filter((e) => !e.undoOf && !undone.has(e.id) && Date.parse(e.createdAt) >= from)
}

/** Holdet, der har bæltet: det, der sidst fik point for et svar, siden runden begyndte. Hjulenes point tæller ikke. */
export function beltHolder(events: ScoreEvent[], from: number): string | null {
  const other: string[] = [...Object.values(WHEEL_NAME), BELT_REASON]
  return since(events, from).filter((e) => e.delta > 0 && !other.includes(e.reason)).at(-1)?.teamId ?? null
}

/** Er det ekstra point givet? */
export const beltAwarded = (events: ScoreEvent[], from: number) => since(events, from).some((e) => e.reason === BELT_REASON)
