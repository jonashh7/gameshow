import { z } from 'zod'
import { cluePoints, hasBelt } from './belt'
import { isJingleIntro, JINGLE_INTROS } from './music'

/**
 * Quizindhold. Ligger i tabeller som KUN hosten kan læse.
 * Skærmen ser aldrig disse objekter direkte, kun det hosten publicerer som LiveContent.
 */

export const MEDIA_KINDS = ['image', 'video', 'audio', 'youtube'] as const
export type MediaKind = (typeof MEDIA_KINDS)[number]

/** Et trin i musikquizzen: hvor meget af sangen der spilles, og hvad det er værd at gætte den her. */
export const snippetSchema = z.object({
  /** null = hele sangen. */
  seconds: z.number().min(0.2).max(600).nullable(),
  points: z.number().int(),
})
export type Snippet = z.infer<typeof snippetSchema>

/** De korte stykker kræver både kunstner og titel. For hele sangen gives 1 point for hver, og den ene er nok. */
export const DEFAULT_SNIPPETS: Snippet[] = [
  { seconds: 1, points: 3 },
  { seconds: 3, points: 2 },
  { seconds: 6, points: 2 },
  { seconds: null, points: 2 },
]

/** Skal holdet kunne både kunstner og titel? Kun når hele sangen spilles, er det nok med den ene. */
export const needsBoth = (s: Snippet) => s.seconds !== null

/** Pointene for et stykke af sangen, som de skal stå på skærmen og i kontrolpanelet. */
export const snippetWorth = (s: Snippet) => (needsBoth(s) || s.points !== 2 ? `${s.points}` : '1+1')

export const snippetLabel = (s: Snippet) => (s.seconds === null ? 'Hele sangen' : `${String(s.seconds).replace('.', ',')} sek.`)

export const mediaSchema = z.object({
  kind: z.enum(MEDIA_KINDS),
  url: z.string().min(1),
  /** Lyd, video og YouTube: start/slut i sekunder. */
  start: z.number().min(0).optional(),
  end: z.number().min(0).optional(),
  /** Musikquiz: udsnit, der spilles i loop, ét ad gangen. Alle begynder ved `start`. */
  snippets: z.array(snippetSchema).optional(),
  /** Video/YouTube: skjul billedet indtil svaret afsløres (musikquiz). */
  audioOnly: z.boolean().optional(),
  /** Billeder: fotografens navn og licens. Står med småt på billedet. */
  credit: z.string().optional(),
})
export type Media = z.infer<typeof mediaSchema>

/** Høres mediet kun, mens der gættes? En uploadet lydfil har aldrig et billede. */
export const isSoundOnly = (m: Media) => m.kind === 'audio' || (m.kind !== 'image' && !!m.audioOnly)

export const zoomSchema = z.object({
  /** Startforstørrelse, f.eks. 6 = 6x zoomet ind. */
  start: z.number().min(1.2).max(20),
  /** Fokuspunkt i procent af billedet. */
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
})
export type Zoom = z.infer<typeof zoomSchema>

export const ROUND_KINDS = ['sequence', 'timer', 'board'] as const
export type RoundKind = (typeof ROUND_KINDS)[number]
export const ROUND_KIND_LABEL: Record<RoundKind, string> = {
  sequence: 'Spørgsmål med trin',
  timer: 'Fysisk runde med timer',
  board: 'Kategoriboard',
}

export const roundSchema = z.object({
  id: z.string(),
  sort: z.number().int(),
  kind: z.enum(ROUND_KINDS),
  title: z.string(),
  subtitle: z.string().default(''),
  enabled: z.boolean().default(true),
  defaultPoints: z.number().int().default(1),
  powerupsAllowed: z.boolean().default(true),
  /** Rundetype-specifik opsætning, f.eks. timerSeconds. */
  config: z.record(z.string(), z.unknown()).default({}),
})
export type Round = z.infer<typeof roundSchema>

export const questionSchema = z.object({
  id: z.string(),
  roundId: z.string(),
  sort: z.number().int(),
  /** Feltets navn på kategoripladen. Bruges kun i runder af typen 'board'. */
  category: z.string().default(''),
  prompt: z.string().default(''),
  media: mediaSchema.nullable().default(null),
  /** Ledetråde, der afsløres én ad gangen. */
  clues: z.array(z.string()).default([]),
  /** Zoom ud-billede: billedet starter zoomet ind og zoomer ud trin for trin. */
  zoom: zoomSchema.nullable().default(null),
  answer: z.string().default(''),
  notes: z.string().default(''),
  /** null = rundens standardpoint. */
  points: z.number().int().nullable().default(null),
  /** Holdene må svare med svarskiltet på telefonen (QR-kode på skærmen). Gælder kun spørgsmål uden billede på skærmen. */
  phoneAnswer: z.boolean().default(false),
})
export type Question = z.infer<typeof questionSchema>

export const contentSchema = z.object({
  rounds: z.array(roundSchema),
  questions: z.array(questionSchema),
})
export type Content = z.infer<typeof contentSchema>

// ---------- Kategoriplade ----------

/** Pladen har 8 felter (4 × 2). Hvert felt er ét spørgsmål med sin egen kategori. */
export const BOARD_SIZE = 8
/** Felter pr. række, så seks felter står i to lige rækker. */
export const boardCols = (tiles: number) => (tiles > 6 ? 4 : tiles > 4 ? 3 : 2)

/** Spørgsmålene, der er plads til på pladen, i rækkefølge. Tomme spørgsmål kommer ikke med. */
export function boardQuestions(qs: Question[]): Question[] {
  return qs.filter((q) => q.prompt.trim() || q.media?.url).slice(0, BOARD_SIZE)
}

/** Brugte felter gemmes i rundens config, så de overlever genindlæsning og andre runder. */
export function configUsed(r: Round): string[] {
  const used = r.config.used
  return Array.isArray(used) ? used.filter((x): x is string => typeof x === 'string') : []
}

/** Holdet efter `id` i rækkefølgen. Ukendt eller manglende id giver det første hold. */
export function nextTeam(teamIds: string[], id: string | null): string | null {
  return teamIds[(id === null ? -1 : teamIds.indexOf(id)) + 1] ?? teamIds[0] ?? null
}

/**
 * Hvem vælger det næste felt? Turen går videre, når svaret på det åbne felt er afsløret.
 * Den regnes fra holdet, der åbnede feltet, også hvis et andet hold overtog spørgsmålet.
 */
export function boardTurn(r: Round, live: LiveContent | null, teamIds: string[]): string | null {
  let turn = typeof r.config.turn === 'string' ? r.config.turn : null
  if (live?.roundId === r.id) {
    if (live.kind === 'board') turn = live.turn
    if (live.kind === 'question' && live.opener !== undefined)
      turn = live.answer !== null ? nextTeam(teamIds, live.opener) : live.opener
  }
  return turn !== null && teamIds.includes(turn) ? turn : null
}

/** Hvorfor begynder holdet? Færrest point, færrest fordele eller lodtrækning. */
export type StartReason = 'points' | 'perks' | 'draw'

/**
 * Holdet, der begynder på pladen: det med færrest point. Står det lige, er det holdet med færrest fordele, og ellers trækkes der lod.
 * `drawn` er holdet, der allerede har vundet lodtrækningen, så den ikke skifter, hvis pladen vises igen.
 */
export function firstChooser(teams: { id: string; points: number; perks: number }[], drawn: string | null = null, random = Math.random): { teamId: string; why?: StartReason } | null {
  const fewest = (list: typeof teams, by: 'points' | 'perks') => list.filter((t) => t[by] === Math.min(...list.map((x) => x[by])))
  const behind = fewest(teams, 'points')
  const bare = fewest(behind, 'perks')
  if (bare.length === 0) return null
  if (teams.length === 1) return { teamId: bare[0].id }
  if (bare.length === 1) return { teamId: bare[0].id, why: behind.length === 1 ? 'points' : 'perks' }
  const team = bare.find((t) => t.id === drawn) ?? bare[Math.floor(random() * bare.length)]
  return { teamId: team.id, why: 'draw' }
}

/** Holdet på feltet svarede forkert, så chancen går videre til det næste hold, der ikke har prøvet. Har alle prøvet, er der ingen. */
export function passOn(q: LiveQuestion, teamIds: string[]): Pick<LiveQuestion, 'missed' | 'turn'> {
  if (!q.turn) return {}
  const missed = [...new Set([...(q.missed ?? []), q.turn])]
  const from = teamIds.indexOf(q.turn)
  const order = [...teamIds.slice(from + 1), ...teamIds.slice(0, Math.max(0, from))]
  return { missed, turn: order.find((id) => !missed.includes(id)) ?? null }
}

/** Brugte felter lige nu. Det, der er live, vinder, så flere host-enheder er enige. */
export function usedTiles(r: Round, live: LiveContent | null): string[] {
  if (live && live.roundId === r.id && (live.kind === 'board' || live.kind === 'question') && live.used) return live.used
  return configUsed(r)
}

/** Sangens udsnit. Billeder har ingen. */
export function snippetsOf(q: Question): Snippet[] {
  return q.media && q.media.kind !== 'image' ? (q.media.snippets ?? []) : []
}

/** Hvilket udsnit hører til dette trin? */
export const snippetIndex = (q: Question, step: number) => Math.min(step, snippetsOf(q).length - 1)

/** En opgave uden svar, f.eks. lydkonkurrencen: holdene er på efter tur, og hosten giver point til det bedste. */
export const isTask = (q: Question) => !!q.prompt.trim() && !q.answer.trim() && !q.media && q.clues.length === 0

/** Antal trin mellem "vis spørgsmål" og "afslør svar". */
export const ZOOM_STEPS_WITHOUT_CLUES = 3
export function revealSteps(q: Question): number {
  const snippets = snippetsOf(q)
  if (snippets.length > 0) return Math.max(q.clues.length, snippets.length - 1)
  if (q.clues.length > 0) return q.clues.length
  return q.zoom ? ZOOM_STEPS_WITHOUT_CLUES : 0
}

export function zoomAt(q: Question, step: number, answered: boolean): number {
  if (!q.zoom || answered) return 1
  const total = revealSteps(q) + 1
  return q.zoom.start - ((q.zoom.start - 1) * step) / total
}

// ---------- Det skærmen får (offentligt) ----------

export type LiveQuestion = {
  kind: 'question'
  roundId: string
  questionId: string
  roundTitle: string
  number: number
  total: number
  prompt: string
  media: Media | null
  mediaPlaying: boolean
  /** Ændres for at starte mediet forfra. */
  mediaNonce: number
  /** Kun de ledetråde, der er afsløret. */
  clues: string[]
  zoom: { scale: number; x: number; y: number } | null
  /** null indtil hosten trykker "Afslør svar". */
  answer: string | null
  points: number
  /** Hosten giver fra 1 til så mange point, alt efter hvor godt svaret er. */
  maxPoints?: number
  /** Så mange point koster et forkert svar. Mangler = det koster ikke noget. */
  penalty?: number
  /** Hosten læser selv spørgsmålet op. `prompt` er tom, indtil svaret afsløres, så hurtige læsere ikke får en fordel. På kategoripladen er den altid tom. */
  readAloud?: true
  /** Antal afslørede trin (til hostens visning). */
  step: number
  /** Musikquiz: hvilket af mediets udsnit der gælder nu. */
  snippet?: number
  /** Kun på kategoripladen: feltets kategori og de brugte felter. */
  category?: string
  used?: string[]
  /** Holdet, der svarer nu, og holdet, der valgte feltet. */
  turn?: string | null
  opener?: string | null
  /** Hold, der har svaret forkert på feltet. */
  missed?: string[]
  /** Opgave uden svar: `turn` er holdet, der er på (null = ingen endnu). */
  task?: boolean
  /** Holdet, der vandt opgaven og har fået sit spin på Lykkehjulet. */
  winner?: string
  /** Svarskiltet på telefonen: to knapper eller et skrivefelt. Skærmen viser QR-koden, indtil svaret afsløres. */
  phoneAnswer?: PhoneAnswer
  /** Svaret er et tal, som holdene skriver et bud på. Det nærmeste hold vinder. */
  closest?: true
  /** Kampen om bæltet: hvornår runden begyndte (ms). Bæltet tilhører holdet, der sidst har fået point siden. */
  beltFrom?: number
  /** Hvornår netop denne kamp begyndte (ms), så Næste-knappen ved, om den er vundet. */
  matchFrom?: number
  /** Hvor mange ledetråde der er læst op. Selve teksten bliver i kontrolpanelet. */
  clue?: { at: number; total: number }
  /** Holdet, der har vundet bæltet og fået det ekstra point. */
  beltWon?: string
  /** Omkampen, når holdene står lige efter sidste runde. */
  tiebreak?: true
  /** Finalen og omkampen: holdenes point er hemmelige på skærmen, indtil vinderen kåres. */
  secretScores?: true
  /** Tæller op, hver gang hosten trykker "Forkert", så skærmen viser det røde kryds. */
  wrong?: number
}

/** Kategoripladen. Indeholder kun kategorinavne, aldrig spørgsmål eller svar. */
export type LiveBoard = {
  kind: 'board'
  roundId: string
  roundTitle: string
  tiles: { id: string; category: string }[]
  used: string[]
  /** Holdet, der skal vælge et felt. */
  turn: string | null
  /** Hvorfor holdet begynder. Vises, til det første felt er åbnet. */
  why?: StartReason
}

export type LiveRoundIntro = {
  kind: 'round-intro'
  roundId: string
  number: number
  title: string
  subtitle: string
  /** Rundens introvideo (mappe i public/) og host-tidspunktet (ms), hvor den blev startet. */
  video?: string
  startedAt?: number
  /** Nøgle til den krypterede udgave af videoen (sealedVideo.ts). Virker den ikke, spilles siden i public/. */
  videoKey?: string
  /** Hvad et forkert svar koster i runden, f.eks. "1" eller "1-2". Vises, når introen er slut, og reglerne forklares. */
  penalty?: string
  /** Breaking news afbryder introen (newsAt sekunder inde). */
  news?: true
  /** Tilbage efter opgaven og hjulet: slutbilledet står uden lyd, mens hosten forklarer reglerne. Næste er første rigtige spørgsmål. */
  rules?: true
}

/** Introvideoer, der kan vælges med config.introVideo. 'mixtape' er MixtapeIntro, jinglerne er JingleIntroView, og 'finale' er en side i public/. */
export const INTRO_VIDEOS = ['finale', 'mixtape', ...JINGLE_INTROS] as const
export function introVideo(r: Round): string | null {
  return INTRO_VIDEOS.find((v) => v === r.config.introVideo) ?? null
}
/** Skal breaking news afbryde rundens intro? Slås til med config.breakingNews og kræver en af jingle-introerne. */
export const hasNews = (r: Round) => r.config.breakingNews === true && isJingleIntro(introVideo(r) ?? undefined)

/** Lynrunde før en runde: holdene gætter emnet ud fra et hint. Rundens navn er hemmeligt og må ikke komme med. */
export type LiveGuess = {
  kind: 'guess'
  roundId: string
  hint: string
  /** Skrivefelt på telefonen og QR-kode på skærmen. */
  phoneAnswer?: PhoneAnswer
}

/** Hintet, der vises før rundens intro. Tomt = ingen gættelyn. */
export const guessHint = (r: Round) => (typeof r.config.guessHint === 'string' ? r.config.guessHint.trim() : '')

export const publishGuess = (r: Round): LiveGuess => ({
  kind: 'guess',
  roundId: r.id,
  hint: guessHint(r),
  ...(qrOn(r) && { phoneAnswer: 'text' as const }),
})

/** Nedtælling til fysiske runder. Kører, når endsAt er sat; ellers står den stille på remainingMs. */
export type LiveTimer = {
  kind: 'timer'
  roundId: string
  roundTitle: string
  subtitle: string
  totalMs: number
  /** Tid tilbage, da uret senest blev startet eller stoppet. */
  remainingMs: number
  /** Host-tidspunkt (ms), hvor uret rammer nul. null = står stille. */
  endsAt: number | null
  /** Turens nummer i runden, talt over alle hold. Mangler = den første. */
  turn?: number
  /** Holdet, der har turen. */
  teamId?: string | null
  /** Holdet har vundet Ekstra tid, som er lagt til turen. */
  extra?: boolean
  /** Holdet, der trak det svære kort i denne tur og har fået et Gratis gæt for det. */
  hard?: string
  /** Hvorfor holdet begynder. Kun med i rundens første tur. */
  why?: StartReason
}

/** Så mange ture får hvert hold med uret. */
export const turnsPerTeam = (r: Round) => Math.max(1, Math.round(Number(r.config.turnsPerTeam) || 2))

export const roundTimerMs = (r: Round) => Math.max(5, Math.round(Number(r.config.timerSeconds) || 60)) * 1000

/** Tid tilbage lige nu, aldrig under nul og aldrig mere, end uret blev startet med. */
export function timerLeft(t: LiveTimer, now: number): number {
  if (t.endsAt === null) return t.remainingMs
  return Math.min(t.remainingMs, Math.max(0, t.endsAt - now))
}

/** Et felt på spillepladen. Hemmelige runder har kun art 'secret' og "???". */
export type MapStop = { art: 'yesno' | 'board' | 'chance' | 'timer' | 'mixtape' | 'buzzer' | 'belt' | 'secret' | 'winner' | 'round'; title: string }

/** Spillepladen: vejen gennem runderne. */
export type LiveMap = {
  kind: 'map'
  roundId: ''
  stops: MapStop[]
  /** Lykkehjulet, der dukker op midt mellem to felter. Sendes kun, mens det bliver afsløret; bagefter er det et felt i `stops`. */
  surprise?: { place: number; title: string }
  /** Feltet, holdene står på. Uden kører rejsen i loop, så reglerne kan forklares. */
  at?: number
  /** Rejsen fra forrige felt og tidspunktet (host-ms), den begyndte. Uden står pladen stille. */
  from?: number
  startedAt?: number
}

/** Introen til Lykkehjulet for den bedste buzzerlyd. Bagefter åbner hjulet, og opgaven lægges tilbage som indhold. */
export type LiveWheelIntro = {
  kind: 'wheel-intro'
  roundId: string
  /** Holdet, der har vundet spinnet. */
  teamId: string
  startedAt: number
  task: LiveQuestion
}

/** Et roligt øjeblik mellem to spørgsmål, så hosten kan tale svaret færdigt. */
export type LiveBreak = {
  kind: 'break'
  roundId: string
  roundTitle: string
  /** Spørgsmålet, der kommer bagefter: id, nummer og hvor mange der er i alt. */
  nextId: string
  number: number
  total: number
  /** Det besvarede spørgsmål, så hosten stadig kan give point for det. */
  after: LiveQuestion | null
  /** Runden gælder mesterbæltet: spørgsmålene hedder kampe. */
  belt?: true
}

/** Buzzerrunden holder en rolig pause mellem spørgsmålene. */
export const hasBreaks = (r: Round) => introVideo(r) === 'aftraekker' || hasBelt(r)

export type LiveContent = LiveBreak | LiveWheelIntro | LiveQuestion | LiveRoundIntro | LiveGuess | LiveBoard | LiveTimer | LiveMap

export function pointsFor(q: Question, r: Round): number {
  return q.points ?? r.defaultPoints
}

/** Runder, hvor hosten selv vurderer svaret og giver fra 1 til dette antal point. Spørgsmål med egne point eller udsnit er undtaget. */
export function maxPointsFor(q: Question, r: Round): number | undefined {
  const max = Math.min(4, Math.round(Number(r.config.maxPoints) || 0))
  return max > 1 && cluePoints(q, r, 0) === undefined && q.points === null && snippetsOf(q).length === 0 ? max : undefined
}

/**
 * Så mange point koster et forkert svar. Styres af config.penalty: et fast tal, eller 'less1' for spørgsmålets point minus 1, dog mindst 1.
 * Opgaver og spørgsmål, som alle hold svarer skriftligt på, koster aldrig noget.
 */
export function penaltyFor(q: Question, r: Round, points = pointsFor(q, r)): number {
  if (isTask(q) || hasPhoneAnswer(q)) return 0
  if (r.config.penalty === 'less1') return Math.max(1, points - 1)
  return Math.max(0, Math.round(Number(r.config.penalty) || 0))
}

/** Hvad koster et forkert svar i hele runden? Tom, hvis det ikke koster noget. */
export function penaltyRange(r: Round, qs: Question[]): string {
  const costs = qs.map((q) => penaltyFor(q, r)).filter((n) => n > 0)
  if (costs.length === 0) return ''
  const [min, max] = [Math.min(...costs), Math.max(...costs)]
  return min === max ? `${min}` : `${min}-${max}`
}

/** Prisen, der vises i rundens intro. Bryder breaking news ind, venter den til regelskærmen, så den ikke forstyrrer nyheden. */
export const introPenalty = (r: Round, qs: Question[], rules = false) => (hasNews(r) && !rules ? '' : penaltyRange(r, qs))

/** Omkampen er ikke en del af ruten. Hosten trykker den selv frem, f.eks. hvis holdene står lige til sidst. */
export const isTiebreak = (r: Round) => r.config.tiebreak === true

/** Den hemmelige runde til sidst ("???" på spillepladen). */
export const isFinale = (r: Round) => guessHint(r) !== '' || introVideo(r) === 'finale'

/** Læser hosten selv rundens spørgsmål op, så teksten ikke må stå på skærmen? Det gør han altid på kategoripladen. */
export const isReadAloud = (r: Round) => r.config.readAloud === true || r.kind === 'board'

/** Et billede på kategoripladen hører til svaret og vises først sammen med det. Zoom ud-billeder er en del af spørgsmålet. */
export const isAnswerImage = (q: Question, r: Round) => r.kind === 'board' && q.media?.kind === 'image' && !q.zoom

/** Stykket af sangen, der gælder lige nu. */
export const liveSnippet = (q: LiveQuestion): Snippet | undefined => (q.snippet === undefined ? undefined : q.media?.snippets?.[q.snippet])

/** Pointene for et rigtigt svar, som de skal stå på skærmen. */
export function gain(q: LiveQuestion): string {
  const s = liveSnippet(q)
  const max = q.maxPoints ?? (s && !needsBoth(s) ? s.points : undefined)
  return max && max > 1 ? `1-${max}` : `${q.points}`
}

/** Knapperne til et rigtigt svar: ét tryk giver så mange point. Kræver sangen både kunstner og titel, er der ingen +1 for det halve. */
export function givesFor(q: LiveQuestion | null, points: number): number[] {
  if (q?.clue) return [points] // ledetråden afgør, hvor meget svaret er værd
  if (q?.maxPoints) return Array.from({ length: q.maxPoints }, (_, i) => i + 1)
  const s = q && liveSnippet(q)
  return points === 1 || (s && needsBoth(s)) ? [points] : [1, points]
}

export type PhoneAnswer = 'yesno' | 'text'

/** Har spørgsmålet et svarskilt på telefonen, når QR-koden er slået til? Et billede eller en video ville tage pladsen fra QR-koden. */
export const hasPhoneAnswer = (q: Question) => q.phoneAnswer && (!q.media || isSoundOnly(q.media))

/** Skriver holdene et bud på et tal, f.eks. "5 dage"? Så vinder det nærmeste hold, også når ingen rammer. */
export const isClosest = (q: Question) => hasPhoneAnswer(q) && /^\d+([.,]\d+)*( [a-zæøå]+)?$/i.test(q.answer.trim())

/** Er svaret ja eller nej? */
const isYesNo = (q: Question) => /^(ja|nej)([^a-zæøå]|$)/i.test(q.answer.trim())

/**
 * Hosten kan slå QR-koden fra for en runde (config.phoneQr = false).
 * Med 'bonus' er den kun fremme, når holdene skal skrive svaret; til ja og nej har de rigtige skilte.
 */
export const qrOn = (r: Round, q?: Question) => r.config.phoneQr !== false && !(r.config.phoneQr === 'bonus' && q && isYesNo(q))

/** Den nye værdi til config.phoneQr, når hosten slår QR-koden til eller fra ved et spørgsmål. Ja/nej og skriftlige svar styres hver for sig. */
export function qrSetting(r: Round, on: boolean, q?: Question): boolean | 'bonus' {
  if (q && isYesNo(q)) return on || (r.config.phoneQr !== false && 'bonus')
  return on && (q && r.config.phoneQr === false ? 'bonus' : true)
}

/** Hvordan svarer holdene på telefonen? Er svaret ja eller nej, får de to knapper. */
export function phoneAnswerFor(q: Question, r: Round): PhoneAnswer | undefined {
  if (!hasPhoneAnswer(q) || !qrOn(r, q)) return undefined
  return isYesNo(q) ? 'yesno' : 'text'
}

/** Bygger den offentlige version af et spørgsmål på et givent trin. Svaret med kun hvis answered. */
export function publishQuestion(
  q: Question,
  r: Round,
  opts: { number: number; total: number; step: number; answered: boolean; mediaPlaying?: boolean; mediaNonce?: number; used?: string[]; turn?: string | null; opener?: string | null; missed?: string[]; beltFrom?: number; matchFrom?: number },
): LiveQuestion {
  const step = Math.min(Math.max(0, opts.step), revealSteps(q))
  const snippets = snippetsOf(q)
  const snippet = snippetIndex(q, step)
  const points = snippets[snippet]?.points ?? cluePoints(q, r, step) ?? pointsFor(q, r)
  const penalty = penaltyFor(q, r, points)
  return {
    kind: 'question',
    roundId: r.id,
    questionId: q.id,
    roundTitle: r.title,
    number: opts.number,
    total: opts.total,
    // På kategoripladen står spørgsmålet aldrig på skærmen, heller ikke sammen med svaret.
    prompt: r.kind === 'board' || (isReadAloud(r) && !opts.answered) ? '' : q.prompt,
    media: isAnswerImage(q, r) && !opts.answered ? null : q.media,
    mediaPlaying: opts.mediaPlaying ?? false,
    mediaNonce: opts.mediaNonce ?? 0,
    clues: hasBelt(r) ? [] : q.clues.slice(0, step),
    zoom: q.zoom ? { scale: zoomAt(q, step, opts.answered), x: q.zoom.x, y: q.zoom.y } : null,
    answer: opts.answered ? q.answer : null,
    points,
    ...(penalty > 0 && { penalty }),
    ...(hasBelt(r) && { beltFrom: opts.beltFrom ?? 0, ...(opts.matchFrom !== undefined && { matchFrom: opts.matchFrom }), ...(q.clues.length > 0 && { clue: { at: step, total: q.clues.length } }) }),
    ...(isTiebreak(r) && { tiebreak: true as const }),
    ...((isFinale(r) || isTiebreak(r)) && { secretScores: true as const }),
    ...(isReadAloud(r) && { readAloud: true as const }),
    ...(maxPointsFor(q, r) && { maxPoints: maxPointsFor(q, r) }),
    step,
    ...(snippets.length > 0 && { snippet }),
    ...(phoneAnswerFor(q, r) && { phoneAnswer: phoneAnswerFor(q, r) }),
    ...(isClosest(q) && { closest: true as const }),
    ...(r.kind !== 'board' && isTask(q) && { task: true, turn: opts.turn ?? null }),
    ...(r.kind === 'board' && { category: q.category, used: opts.used ?? [], turn: opts.turn ?? null, opener: opts.opener ?? null, ...(opts.missed?.length && { missed: opts.missed }) }),
  }
}

export function publishBoard(r: Round, qs: Question[], used: string[], turn: string | null, why?: StartReason): LiveBoard {
  return {
    kind: 'board',
    roundId: r.id,
    roundTitle: r.title,
    tiles: boardQuestions(qs).map((q) => ({ id: q.id, category: q.category })),
    used,
    turn,
    ...(why && { why }),
  }
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/)
  if (m) return m[1]
  return /^[\w-]{11}$/.test(url) ? url : null
}

export function guessMediaKind(url: string, mime?: string): MediaKind {
  const s = (mime ?? url).toLowerCase()
  if (/youtu\.?be/.test(url)) return 'youtube'
  if (s.startsWith('video') || /\.(mp4|webm|mov|m4v)(\?|$)/.test(s)) return 'video'
  if (s.startsWith('audio') || /\.(mp3|wav|ogg|m4a|aac)(\?|$)/.test(s)) return 'audio'
  return 'image'
}
