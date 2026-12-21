/**
 * Offentlig spiltilstand. Alt her må deltagerskærmen se.
 * Svar og quizmasternoter hører IKKE hjemme her (de kommer i question_secrets i trin 2).
 */

export type Team = {
  id: string
  name: string
  color: string
  photoUrl: string | null
  sort: number
}

/**
 * Point er append-only hændelser. Scoren er summen af delta.
 * Fortryd = en ny hændelse med modsat delta og undoOf = den fortrudte hændelse.
 */
export type ScoreEvent = {
  id: string
  teamId: string
  delta: number
  reason: string
  undoOf: string | null
  createdAt: string
}

export type Scene = 'waiting' | 'scoreboard' | 'pause' | 'black'

export type LiveState = {
  /** Før showet går live, viser skærmen altid venteskærmen. */
  isLive: boolean
  scene: Scene
  /** Scenen der var før pause/sort skærm, så "Fortsæt" kan vende tilbage. */
  resumeScene: Scene | null
  /** Standardpoint for +N-knappen. Bliver pr. runde i trin 2. */
  defaultPoints: number
  /** Stiger ved hver ændring. Bruges til "seneste handling vinder". */
  version: number
}

export type Snapshot = {
  showId: string
  teams: Team[]
  events: ScoreEvent[]
  live: LiveState
}

export type Mutation =
  | { type: 'team.add'; team: Team }
  | { type: 'team.update'; id: string; patch: Partial<Omit<Team, 'id'>> }
  | { type: 'team.remove'; id: string }
  | { type: 'score.add'; event: ScoreEvent }
  | { type: 'score.reset' }
  | { type: 'live.set'; patch: Partial<Omit<LiveState, 'version'>> }

export const initialLive = (): LiveState => ({
  isLive: false,
  scene: 'waiting',
  resumeScene: null,
  defaultPoints: 1,
  version: 0,
})

export const emptySnapshot = (showId: string): Snapshot => ({
  showId,
  teams: [],
  events: [],
  live: initialLive(),
})
