import { standings } from './scores'
import type { ScoreEvent, Team } from './types'

/** Neonræset før stillingen. Ren logik, så målrækkefølgen altid passer med pointene. */

export type Vehicle = 'cabriolet' | 'ladcykel' | 'knallert' | 'trehjuler'

export type Racer = {
  team: Team
  score: number
  vehicle: Vehicle
  /** Pladserne undervejs og til sidst: 0 er bagest og 1 er forrest på skærmen. */
  way: number[]
}

/** Førerholdet kører cabriolet, sidstepladsen trehjuler. Har alle lige mange point, må alle tage trehjuleren. */
export function racers(teams: Team[], events: ScoreEvent[]): Racer[] {
  const rows = standings(teams, events)
  const top = Math.max(...rows.map((r) => r.score))
  const low = Math.min(...rows.map((r) => r.score))
  const share = (score: number) => (top === low ? 0.5 : (score - low) / (top - low))
  return [...teams]
    .sort((a, b) => a.sort - b.sort)
    .map((team, i) => {
      const { score } = rows.find((r) => r.team.id === team.id)!
      const vehicle = score === low ? 'trehjuler' : score === top ? 'cabriolet' : i % 2 ? 'knallert' : 'ladcykel'
      const end = share(score)
      // Undervejs skiftes de til at føre, og lige før mål ser det ud til at gå den forkerte vej.
      const lead = i % 2
      return { team, score, vehicle, way: [0, 0.3 + lead * 0.35, 0.65 - lead * 0.35, top === low ? 0.4 + lead * 0.2 : 0.25 + (1 - end) * 0.5, end] }
    })
}
