import type { Question, Round } from './content'
import type { ScoreEvent } from './types'
import { WHEEL_NAME } from './wheel'

/**
 * Body Slam-udgaven. Førerholdet har mesterbæltet gennem hele quizzen (champion i lead.ts).
 * I runder med config.matches er hvert spørgsmål en kamp, og nogle har ledetråde, som hosten læser op.
 */

/**
 * Skal skærmen have wrestling-grafik? Det afgør quizzens adresse, f.eks. "body-slam-2027",
 * så titlen kan være den samme som nytårsaften, og BODYSLAM EDITION først afsløres til sidst i introen.
 */
export const isWrestling = (showId: string) => /body-?slam/i.test(showId)

/** Hedder rundens spørgsmål kampe? Slås til med config.matches. */
export const hasMatches = (r: Round) => r.config.matches === true

/** Point for et rigtigt svar efter første, anden og tredje ledetråd. */
const CLUE_POINTS = [3, 2, 1]

/** Hvad er kampen værd lige nu? Før første ledetråd er den det samme værd som ved den. Uden ledetråde gælder spørgsmålets egne point. */
export function cluePoints(q: Question, r: Round, step: number): number | undefined {
  if (!hasMatches(r) || q.clues.length === 0) return undefined
  return CLUE_POINTS[Math.min(Math.max(0, step - 1), CLUE_POINTS.length - 1)]
}

/** Har et hold fået point for et svar siden `from`? Hjulenes point og fortrudte point tæller ikke. */
export function isWon(events: ScoreEvent[], from: number): boolean {
  const undone = new Set(events.map((e) => e.undoOf))
  const wheels: string[] = Object.values(WHEEL_NAME)
  return events.some((e) => e.delta > 0 && !e.undoOf && !undone.has(e.id) && !wheels.includes(e.reason) && Date.parse(e.createdAt) >= from)
}
