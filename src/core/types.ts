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
  /** Vundet på hjulene. Læses med powerupsOf. */
  powerups?: Partial<Powerups>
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

import type { LiveContent } from './content'
import { initialWheel, type Powerups, type WheelState } from './wheel'

export type Scene = 'waiting' | 'intro' | 'scoreboard' | 'pause' | 'black' | 'content' | 'wheel' | 'winner' | 'var' | 'var-medhold' | 'var-afvist'

export type LiveState = {
  /** Før showet går live, viser skærmen altid venteskærmen. */
  isLive: boolean
  scene: Scene
  /** Scenen der var før pause, sort skærm eller VAR-tjek, så "Fortsæt" kan vende tilbage. */
  resumeScene: Scene | null
  /** Standardpoint for +N-knappen. Sættes automatisk fra runden/spørgsmålet, der er live. */
  defaultPoints: number
  /** Det rundeindhold, skærmen viser i scenen 'content'. Indeholder KUN det offentliggjorte. */
  content: LiveContent | null
  /** Tidspunkt (ms) hvor introen blev startet. Skærmen afspiller fra den position. */
  introStartedAt: number | null
  /** Må gæster oprette hold via QR-koden? Gælder kun, før showet er live. */
  signupOpen: boolean
  wheel: WheelState
  /** Tidspunkt (ms) hvor vinderfejringen blev startet. */
  winnerAt: number | null
  /** Hosten har slået baggrundsmusikken fra. */
  musicOff: boolean
  /** Baggrundsmusikkens lydstyrke, 0-100. 50 er standard. */
  musicVolume: number
  /** Tidspunkt (ms) hvor champagneflaskerne på stillingen blev rystet. */
  corksAt: number | null
  /** Holdet, der brokker sig under VAR-tjekket, og derfor er på forbryderfoto. null = intet hold valgt. */
  suspect: string | null
  /** Hvor langt showet er nået på spillepladen. -1 = ikke begyndt. */
  progress: number
  /** Stiger ved hver ændring. Bruges til "seneste handling vinder". */
  version: number
}

export type Snapshot = {
  showId: string
  /** Showets titel, vises på venteskærmen. */
  title: string
  subtitle: string
  /** Sidste tekst i vinderfejringen. */
  endText: string
  /** En låst quiz kan ses, men ikke ændres. Databasen håndhæver det samme. */
  locked: boolean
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
  /** Genstart quizzen: alle point og skærmstatus nulstilles. Holdene beholdes, hvis keepTeams. */
  | { type: 'show.restart'; keepTeams: boolean }
  | { type: 'show.rename'; title: string; subtitle: string; endText: string }
  | { type: 'live.set'; patch: Partial<Omit<LiveState, 'version'>> }

export const initialLive = (): LiveState => ({
  isLive: false,
  scene: 'waiting',
  resumeScene: null,
  defaultPoints: 1,
  content: null,
  introStartedAt: null,
  signupOpen: true,
  wheel: initialWheel(),
  winnerAt: null,
  musicOff: false,
  musicVolume: 50,
  corksAt: null,
  suspect: null,
  progress: -1,
  version: 0,
})

/** Flest hold i et show. Databasen håndhæver det samme ved tilmelding. */
export const MAX_TEAMS = 8

export const canSignUp = (l: LiveState) => l.signupOpen && !l.isLive

export const DEFAULT_TITLE = "Jonas's store nytårs quiz 2026"
export const DEFAULT_SUBTITLE = 'elsker alle Rasmus?'
export const DEFAULT_END_TEXT = 'Godt nytår!'

export const emptySnapshot = (showId: string): Snapshot => ({
  showId,
  title: DEFAULT_TITLE,
  subtitle: DEFAULT_SUBTITLE,
  endText: DEFAULT_END_TEXT,
  locked: false,
  teams: [],
  events: [],
  live: initialLive(),
})
