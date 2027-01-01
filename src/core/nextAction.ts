import { BELT_POINTS, beltAwarded, beltHolder, cluePoints, hasBelt } from './belt'
import { boardQuestions, hasBreaks, introVideo, isReadAloud, isTask, nextTeam, revealSteps, snippetsOf, timerLeft, turnsPerTeam, usedTiles, type Content, type LiveContent, type LiveQuestion, type LiveTimer, type MapStop, type Question, type Round } from './content'
import { CHAMPAGNE_SECONDS } from './champagne'
import { route } from './map'
import { INTRO_SECONDS, introSeconds, newsAt, PRIZE_INTRO_SECONDS, WHEEL_INTRO_SECONDS } from './music'
import type { LiveState, Snapshot, Team } from './types'
import { nextSpinner, WHEEL_NAME } from './wheel'

/**
 * Showets røde tråd: hvad gør den store Næste-knap lige nu?
 * Den fører kun videre. Ur, lyd og hjul styres med deres egne knapper, der står fremme, når de skal bruges.
 * Ren funktion, så hele aftenen kan testes. Handlingerne udføres i features/host/runNext.ts.
 */

/** Så længe vises rejsen på spillepladen, før rundens intro starter. */
export const TRAVEL_MS = 5200
/** Rejsen til et felt. På vej til Lykkehjulet spiller overraskelsen med sang. */
export const travelMs = (art?: MapStop['art']) => (art === 'chance' ? WHEEL_INTRO_SECONDS * 1000 : TRAVEL_MS)
/** STOP kan først bruges, når hjulet er oppe i fart. */
export const MIN_SPIN_MS = 1000

export type NextRun =
  | { do: 'live' | 'intro' | 'map' | 'resume' | 'content' | 'answer' | 'closeWheel' | 'pick-tile' | 'scoreboard' | 'corks' | 'prize-wheel' }
  /** Rejs til et felt på spillepladen, eller åbn det, holdene allerede står på. */
  | { do: 'goto' | 'open'; stop: number }
  | { do: 'winner'; stop: number }
  | { do: 'round-intro' | 'news' | 'rules' | 'board' | 'timer-ready'; round: Round; turn?: number }
  | { do: 'question' | 'break'; round: Round; question: Question }
  | { do: 'step'; step: number }
  | { do: 'wheel-team'; teamId: string }
  /** Bæltets ekstra point til holdet, der har det efter hovedkampen. */
  | { do: 'belt'; teamId: string }
  /** Opgave uden svar: næste hold er på. */
  | { do: 'task-team'; round: Round; teamId: string }

export type NextColor = 'red' | 'pink' | 'purple' | 'cyan' | 'blue' | 'green' | 'yellow' | 'orange' | 'slate'

export type NextAction = {
  label: string
  /** Lille linje under teksten, f.eks. en huskeseddel til hosten. */
  hint?: string
  color: NextColor
  /** null = der er ikke noget at trykke på lige nu. */
  run: NextRun | null
}

export type NextInput = {
  snapshot: Snapshot
  content: Content
  now: number
  /** Feltet, hosten har valgt på kategoripladen. */
  tileId?: string | null
  /** Tid tilbage på uret, målt på denne enhed. */
  timeLeft?: number
}

const sortedTeams = (teams: Team[]) => [...teams].sort((a, b) => a.sort - b.sort)
const wait = (label: string, hint?: string): NextAction => ({ label, hint, color: 'slate', run: null })

export function nextAction(input: NextInput): NextAction {
  const { live } = input.snapshot
  if (!live.isLive) return { label: 'Gå live', hint: 'Starter showet med introen', color: 'red', run: { do: 'live' } }
  if (input.content.rounds.length === 0) return wait('Henter runderne…')

  switch (live.scene) {
    case 'pause':
    case 'black':
      return { label: 'Fortsæt showet', hint: live.scene === 'pause' ? 'Pauseskærmen er fremme' : 'Skærmen er sort', color: 'green', run: { do: 'resume' } }
    case 'var':
      return wait('Vælg Medhold eller Afvist', 'Tryk på VAR igen for at droppe det')
    case 'var-medhold':
    case 'var-afvist':
      return { label: 'Fortsæt showet', hint: 'Hvor I slap', color: 'green', run: { do: 'resume' } }
    case 'waiting':
      return live.progress < 0
        ? { label: 'Start introen', color: 'purple', run: { do: 'intro' } }
        : onScoreboard(input)
    case 'intro':
      if (live.introStartedAt === null) return { label: 'Start introen', color: 'purple', run: { do: 'intro' } }
      if (input.now < live.introStartedAt + INTRO_SECONDS * 1000)
        return { label: 'Spring introen over', hint: 'Introen spiller', color: 'slate', run: { do: 'map' } }
      return toStop(input, live.progress + 1)
    case 'winner':
      return wait('Showet er slut', 'Tak for i aften!')
    case 'wheel':
      return onWheel(input)
    case 'scoreboard':
      return onScoreboard(input)
    case 'content':
      return onContent(input)
  }
}

/** Videre til et felt på spillepladen. */
function toStop({ content }: NextInput, index: number): NextAction {
  const stop = route(content.rounds)[index]
  if (!stop) return wait('Showet er slut', 'Tak for i aften!')
  if (stop.art === 'winner') return { label: 'Kår vinderen', hint: 'Tjek pointene først', color: 'orange', run: { do: 'winner', stop: index } }
  const beyond = route(content.rounds)[index + 1]
  if (stop.art === 'chance' && beyond?.round)
    return { label: `Næste runde: ${beyond.round.title}`, hint: `${stop.title} dukker op på vejen`, color: 'pink', run: { do: 'goto', stop: index } }
  return { label: `Næste runde: ${stop.round?.title || stop.title}`, hint: 'Holdene rykker frem på spillepladen', color: 'pink', run: { do: 'goto', stop: index } }
}

/** Runden er slut: hvad kommer efter den på spillepladen? */
function afterRound(input: NextInput, roundId: string): NextAction {
  const { progress } = input.snapshot.live
  const stops = route(input.content.rounds)
  const at = stops.findIndex((s) => s.round?.id === roundId)
  if (at < 0) return toStop(input, progress + 1)
  // Er Lykkehjulet allerede kørt, springes det over.
  const wheelDone = stops[at + 1]?.art === 'chance' && progress === at + 1
  return toStop(input, at + (wheelDone ? 2 : 1))
}

/** Pointtavlen vises tit mellem to spørgsmål. Er der noget i gang, skal det først frem igen. */
function onScoreboard(input: NextInput): NextAction {
  const { scene, corksAt } = input.snapshot.live
  if (scene === 'scoreboard' && corksAt !== null && input.now < corksAt + CHAMPAGNE_SECONDS * 1000) return { label: 'Spring champagnen over', hint: 'Stillingen kommer af sig selv', color: 'slate', run: { do: 'scoreboard' } }
  const c = input.snapshot.live.content
  const busy = c?.kind === 'board' || c?.kind === 'timer' || c?.kind === 'guess' || (c?.kind === 'question' && c.answer === null)
  if (!busy) return onContent(input)
  const next = onContent(input)
  // Er runden reelt færdig, går vi bare videre.
  if (next.run?.do === 'goto' || next.run?.do === 'winner') return next
  return { label: 'Tilbage til runden', hint: 'Viser runden på skærmen igen', color: 'cyan', run: { do: 'content' } }
}

function onContent(input: NextInput): NextAction {
  const { live } = input.snapshot
  const c = live.content
  switch (c?.kind) {
    default: // intet indhold, eller noget fra en ældre version
      return toStop(input, live.progress + 1)
    case 'map':
      return onMap(input, c)
    case 'guess': {
      const round = roundOf(input, c)
      return round ? { label: 'Afslør emnet', hint: 'Når alle hold har gættet', color: 'purple', run: { do: 'round-intro', round } } : toStop(input, live.progress + 1)
    }
    case 'round-intro': {
      const round = roundOf(input, c)
      if (!round) return toStop(input, live.progress + 1)
      if (c.rules) {
        const first = questionsIn(input, round).find((q) => !isTask(q))
        return first ? { label: 'Første spørgsmål', hint: 'Når reglerne er forklaret', color: 'pink', run: { do: 'question', round, question: first } } : afterRound(input, round.id)
      }
      const played = input.now - (c.startedAt ?? 0)
      const playing = !!c.video && played < introSeconds(c) * 1000
      const start = startRound(input, round)
      if (c.news && played < newsAt(c.video) * 1000) return { label: 'Spring til breaking news', hint: 'Kommer af sig selv om lidt', color: 'slate', run: { do: 'news', round } }
      if (playing) return { ...start, label: c.news ? 'Spring nyheden over' : 'Spring introen over', hint: start.label, color: 'slate' }
      return introVideo(round) === 'finale' ? { ...start, hint: 'Giv først point for rigtige gæt' } : start
    }
    case 'question':
      return onQuestion(input, c)
    case 'break': {
      const round = roundOf(input, c)
      const question = input.content.questions.find((q) => q.id === c.nextId)
      if (!round || !question) return afterRound(input, c.roundId)
      const [last, next, one] = namesOf(round)
      return { label: c.number === c.total ? last : next, hint: `${one} ${c.number} af ${c.total}`, color: 'pink', run: { do: 'question', round, question } }
    }
    case 'wheel-intro': {
      const end = c.startedAt + PRIZE_INTRO_SECONDS * 1000
      if (input.now < end) return { label: 'Spring introen over', hint: `${WHEEL_NAME.buzzer}et er på vej`, color: 'slate', run: { do: 'prize-wheel' } }
      if (input.now < end + 800) return wait(`${WHEEL_NAME.buzzer}et er på vej…`, 'Starter af sig selv')
      return { label: `Start ${WHEEL_NAME.buzzer}et`, color: 'pink', run: { do: 'prize-wheel' } }
    }
    case 'board': {
      const round = roundOf(input, c)
      return round ? onBoard(input, round) : toStop(input, live.progress + 1)
    }
    case 'timer':
      return onTimer(input, c)
  }
}

const roundOf = (input: NextInput, c: LiveContent) => input.content.rounds.find((r) => r.id === c.roundId)
const questionsIn = (input: NextInput, round: Round) => input.content.questions.filter((q) => q.roundId === round.id).sort((a, b) => a.sort - b.sort)

function onMap(input: NextInput, map: Extract<LiveContent, { kind: 'map' }>): NextAction {
  const { progress } = input.snapshot.live
  if (map.startedAt === undefined) return toStop(input, progress + 1)
  // progress følger ruten. Pladsen på selve pladen (map.at) springer det skjulte hjul over.
  const stop = route(input.content.rounds)[progress]
  if (!stop) return toStop(input, progress + 1)
  const name = stop.round?.title || stop.title
  // Runden åbner selv. Lykkes det ikke (siden blev f.eks. genindlæst), kan knappen gøre det.
  if (stop.art === 'chance' && input.now < map.startedAt + travelMs(stop.art))
    return { label: 'Spring introen over', hint: `${name} er på vej`, color: 'slate', run: { do: 'open', stop: progress } }
  if (input.now < map.startedAt + travelMs(stop.art) + 800) return wait(`På vej til ${name}…`, 'Starter af sig selv')
  return { label: `Start ${name}`, color: 'pink', run: { do: 'open', stop: progress } }
}

/** Fra rundens intro til selve runden. */
function startRound(input: NextInput, round: Round): NextAction {
  if (round.kind === 'board') return { label: 'Vis kategoripladen', color: 'cyan', run: { do: 'board', round } }
  if (round.kind === 'timer') return { label: 'Vis uret', color: 'cyan', run: { do: 'timer-ready', round, turn: 1 } }
  const first = questionsIn(input, round)[0]
  if (first && isTask(first)) return { label: 'Vis opgaven', hint: first.prompt, color: 'pink', run: { do: 'question', round, question: first } }
  return first ? { label: hasBelt(round) ? 'Første kamp' : 'Første spørgsmål', color: 'pink', run: { do: 'question', round, question: first } } : afterRound(input, round.id)
}

/** I runden om mesterbæltet hedder spørgsmålene kampe. */
const namesOf = (r: Round) => (hasBelt(r) ? ['Hovedkampen', 'Næste kamp', 'Kamp'] : ['Sidste spørgsmål', 'Næste spørgsmål', 'Spørgsmål'])

function onQuestion(input: NextInput, lq: LiveQuestion): NextAction {
  const round = roundOf(input, lq)
  const qs = round ? questionsIn(input, round) : []
  const i = qs.findIndex((q) => q.id === lq.questionId)
  if (!round || i < 0) return afterRound(input, lq.roundId)
  const q = qs[i]

  if (lq.task) {
    const teams = sortedTeams(input.snapshot.teams)
    const team = teams[teams.findIndex((t) => t.id === lq.turn) + 1]
    if (team && !lq.winner) return { label: `${lq.turn ? 'Næste hold' : 'Første hold'}: ${team.name}`, color: 'cyan', run: { do: 'task-team', round, teamId: team.id } }
    if (teams.length > 0 && !lq.winner) return wait('Vælg det bedste hold nedenfor', `Holdet vinder et spin på ${WHEEL_NAME.buzzer}et`)
    const next = qs[i + 1]
    // Efter hjulet er der ro til reglerne, før det går løs.
    if (next && lq.winner && qs.slice(0, i).every(isTask) && !isTask(next)) return { label: 'Forklar reglerne', hint: 'Viser rundens skærm igen', color: 'purple', run: { do: 'rules', round } }
    return next ? { label: i === 0 ? 'Første spørgsmål' : 'Næste spørgsmål', color: 'pink', run: { do: 'question', round, question: next } } : afterRound(input, round.id)
  }

  if (lq.answer !== null) {
    const done = { hint: scored(input, lq) ? undefined : 'Husk at give point' }
    if (round.kind === 'board') {
      const left = freeTiles(input, round).length
      const teams = sortedTeams(input.snapshot.teams)
      const chooser = teams.find((t) => t.id === nextTeam(teams.map((x) => x.id), lq.opener ?? null))
      return left > 0 ? { label: 'Tilbage til pladen', hint: chooser ? `Giv point. Så vælger ${chooser.name}` : 'Husk at give point', color: 'cyan', run: { do: 'board', round } } : { ...afterRound(input, round.id), ...done }
    }
    const next = qs[i + 1]
    if (next && hasBreaks(round)) return { label: 'Rolig pause', ...done, color: 'purple', run: { do: 'break', round, question: next } }
    const last = isReadAloud(round) && i + 2 === qs.length
    if (!next && hasBelt(round)) {
      const { events, teams } = input.snapshot
      const holder = teams.find((t) => t.id === beltHolder(events, lq.beltFrom ?? 0))
      if (holder && !beltAwarded(events, lq.beltFrom ?? 0)) return { label: `Giv bæltet: +${BELT_POINTS} til ${holder.name}`, hint: scored(input, lq) ? undefined : 'Giv først point for hovedkampen', color: 'yellow', run: { do: 'belt', teamId: holder.id } }
    }
    const names = namesOf(round)
    return next ? { label: last ? names[0] : names[1], ...done, color: 'pink', run: { do: 'question', round, question: next } } : { ...afterRound(input, round.id), ...done }
  }

  // Lyd og video styres med knapperne ved spørgsmålet. Her føres der kun videre til svaret.
  if (q.media && q.media.kind !== 'image') {
    const unplayed = !lq.mediaPlaying && lq.mediaNonce === 0
    if (snippetsOf(q).length > 0 || lq.step >= revealSteps(q)) return { ...showAnswer(q), ...(unplayed && { hint: 'Lyden er ikke spillet endnu' }) }
  }

  // Har et hold gættet wrestleren, er der ingen grund til at læse resten af ledetrådene.
  if (lq.step < revealSteps(q) && !scored(input, lq)) {
    const step = lq.step + 1
    const run: NextRun = { do: 'step', step }
    if (q.clues.length > 0) return { label: `${hasBelt(round) ? 'Læs' : 'Vis'} ledetråd ${step}`, hint: `${step} af ${q.clues.length}${hasBelt(round) ? `, til ${cluePoints(q, round, step)} point` : ''}`, color: 'yellow', run }
    return { label: 'Zoom ud', hint: `Trin ${step} af ${revealSteps(q)}`, color: 'yellow', run }
  }
  return showAnswer(q)
}

/** Er kampen om bæltet vundet? I andre runder ved vi det ikke. */
const scored = ({ snapshot }: NextInput, lq: LiveQuestion) => lq.matchFrom !== undefined && beltHolder(snapshot.events, lq.matchFrom) !== null

const showAnswer = (q: Question): NextAction => ({ label: 'Vis svar', hint: q.answer ? `Svar: ${q.answer}` : undefined, color: 'green', run: { do: 'answer' } })

function freeTiles(input: NextInput, round: Round): Question[] {
  const used = usedTiles(round, input.snapshot.live.content)
  return boardQuestions(questionsIn(input, round)).filter((q) => !used.includes(q.id))
}

function onBoard(input: NextInput, round: Round): NextAction {
  const free = freeTiles(input, round)
  if (free.length === 0) return afterRound(input, round.id)
  const tile = free.find((q) => q.id === input.tileId)
  if (tile) return { label: `Vis spørgsmålet: ${tile.category || 'valgt felt'}`, color: 'pink', run: { do: 'question', round, question: tile } }
  return { label: 'Vælg et felt på pladen', hint: 'Tryk på det felt, holdet vælger', color: 'yellow', run: { do: 'pick-tile' } }
}

/** Fysisk runde: holdene skiftes med uret, til alle har haft deres ture. */
function onTimer(input: NextInput, t: LiveTimer): NextAction {
  const round = roundOf(input, t)
  const left = input.timeLeft ?? timerLeft(t, input.now)
  const teams = sortedTeams(input.snapshot.teams)
  const turn = t.turn ?? 1
  // Uret har sine egne knapper. Næste er først klar, når tiden er gået, eller uret er sat på pause.
  if (left > 0 && t.endsAt !== null) return wait('Uret kører…', 'Sæt det på pause for at gå videre før tid')
  if (left > 0 && left >= t.totalMs) return wait('Start uret nedenfor', teams.find((x) => x.id === t.teamId)?.name)
  if (round && turn < Math.max(1, teams.length) * turnsPerTeam(round)) {
    const next = nextTeam(teams.map((x) => x.id), t.teamId ?? null)
    const name = teams.find((x) => x.id === next)?.name
    return { label: name ? `Næste tur: ${name}` : 'Næste tur', hint: 'Husk at give point', color: 'cyan', run: { do: 'timer-ready', round, turn: turn + 1 } }
  }
  const after = { ...afterRound(input, t.roundId), hint: 'Husk at give point' }
  // Midtvejs i showet: efter uret vises stillingen én gang, før næste runde.
  if (input.snapshot.live.scene !== 'scoreboard' && after.run?.do === 'goto') return { ...after, label: 'Vis stillingen', hint: 'Giv point først, så rystes flaskerne', color: 'yellow', run: { do: 'corks' } }
  return after
}

function onWheel(input: NextInput): NextAction {
  const { live } = input.snapshot
  const teams = sortedTeams(input.snapshot.teams)
  const { spin, mode, fields } = live.wheel
  const team = teams.find((t) => t.id === live.wheel.teamId)
  const next = nextSpinner(live.wheel, teams)
  const leave = (): NextAction => leaveWheel(input, live)

  if (spin && !spin.applied) {
    if (spin.stoppedAt !== null) return wait('Hjulet bremser…')
    return wait('Hjulet kører…', 'Tryk STOP nedenfor')
  }
  if (teams.length === 0 || fields.length === 0) return leave()
  // Alle hold får ét spin på Lykkehjulet. Turen skifter af sig selv; knappen kan gøre det før tid.
  if (spin && next) return { label: `Næste hold: ${next.name}`, hint: 'Skifter af sig selv om lidt', color: 'cyan', run: { do: 'wheel-team', teamId: next.id } }
  if (spin || (mode === 'chance' && !next)) return leave()
  if (!team) return { label: `Vælg hold: ${(next ?? teams[0]).name}`, color: 'cyan', run: { do: 'wheel-team', teamId: (next ?? teams[0]).id } }
  return wait('Tryk SPIN nedenfor', team.name)
}

function leaveWheel(input: NextInput, live: LiveState): NextAction {
  // Efter hjulet for den bedste buzzerlyd går runden videre uden om opgaven.
  if (live.wheel.mode === 'buzzer') return onContent(input)
  const onRoute = live.wheel.mode === 'chance' && route(input.content.rounds)[live.progress]?.art === 'chance'
  if (onRoute) return toStop(input, live.progress + 1)
  return { label: `Luk ${WHEEL_NAME[live.wheel.mode]}et`, hint: 'Tilbage til showet', color: 'cyan', run: { do: 'closeWheel' } }
}
