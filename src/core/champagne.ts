import { standings } from './scores'
import type { ScoreEvent, Team } from './types'

/** Champagnepropperne: flaskerne rystes, og propperne ryger af, sidstepladsen først. Ren logik, så højderne altid passer med pointene. */

/** Tiderne passer med lydene: scripts/make-champagne-sounds.py. */
export const SHAKE_FROM = 0.7
export const SHAKE_END = 4.2
/** Den bagerste flaske giver op. */
export const FIRST_POP = 4.9
/** Førerholdets prop. De andre går lige inden, tæt efter hinanden, mens skummet begynder at ramme skærmen. */
export const BANG = 5.6
/** Derefter står stillingen roligt. */
export const CHAMPAGNE_SECONDS = 10.5

export type Pour = {
  team: Team
  score: number
  /** Strålens højde: 0 er sidstepladsen, 1 er førerholdet. */
  share: number
  leads: boolean
  popAt: number
  /** pfft = sølle, prop = almindelig, bang = ud over hele skærmen. */
  pop: 'pfft' | 'prop' | 'bang'
}

/** Et hold pr. flaske i den faste rækkefølge, så placeringen ikke røber noget. Hold med lige mange point popper sammen. */
export function pours(teams: Team[], events: ScoreEvent[]): Pour[] {
  const rows = standings(teams, events)
  const steps = [...new Set(rows.map((r) => r.score))].sort((a, b) => a - b)
  const top = steps[steps.length - 1]
  const low = Math.min(0, steps[0])
  return [...teams]
    .sort((a, b) => a.sort - b.sort)
    .map((team) => {
      const { score } = rows.find((r) => r.team.id === team.id)!
      const step = steps.indexOf(score)
      const leads = score === top
      const pop = leads ? 'bang' : step === 0 ? 'pfft' : 'prop'
      // Står alle lige, er der ingen at vente på.
      const popAt = steps.length === 1 ? FIRST_POP : FIRST_POP + ((BANG - FIRST_POP) * step) / (steps.length - 1)
      return { team, score, share: leads ? 1 : (score - low) / (top - low), leads, popAt, pop }
    })
}
