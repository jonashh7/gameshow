import { BELT_POINTS, BELT_REASON, hasBelt } from '../../core/belt'
import { boardTurn, firstChooser, passOn, qrSetting, isTask, roundTimerMs, timerLeft, configUsed, introVideo, guessHint, hasNews, isTiebreak, publishGuess, nextTeam, introPenalty, publishBoard, publishQuestion, snippetsOf, usedTiles, type Content, type LiveContent, type LiveQuestion, type LiveTimer, type Question, type Round, type StartReason } from '../../core/content'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { publishMap, route } from '../../core/map'
import { newsAt, PRIZE_INTRO_SECONDS, WINNER_SECONDS } from '../../core/music'
import { travelMs } from '../../core/nextAction'
import { atRest, restore, stepBefore } from '../../core/stepBack'
import { scoresByTeam } from '../../core/scores'
import { useShow } from '../../core/store'
import type { Team } from '../../core/types'
import { isInterruption, isVar, type Verdict } from '../../core/varCheck'
import { EXTRA_TIME_MS, POWERUP_KINDS, powerupsOf } from '../../core/wheel'
import { usePrepared } from './prepared'
import { scoreMutation } from './score'
import { useStepHistory } from './stepHistory'
import { adjustPowerup, bindPowerups, isTurning, openWheel } from './wheelActions'

/** Handlinger der sender rundeindhold til skærmen. Al publicering går gennem publishQuestion. */

const dispatch = (...a: Parameters<ReturnType<typeof useShow.getState>['dispatch']>) => useShow.getState().dispatch(...a)

export function roundNumber(roundId: string): number {
  const enabled = roundsSorted(useContent.getState().content).filter((r) => r.enabled && !isTiebreak(r))
  return enabled.findIndex((r) => r.id === roundId) + 1
}

const roundsNow = () => roundsSorted(useContent.getState().content)

/** Stoppene på spillepladen, med rigtige navne til hosten. */
export const routeNow = () => route(roundsNow())

/** Rundens plads på spillepladen, så pladen husker, hvor langt showet er. */
function progressOf(round: Round) {
  const i = routeNow().findIndex((s) => s.round?.id === round.id)
  return i < 0 ? {} : { progress: i }
}

/** Prisen for et forkert svar, så den kan stå på skærmen, mens reglerne forklares. */
function penaltyOf(round: Round, rules = false) {
  const penalty = introPenalty(round, questionsOf(useContent.getState().content, round.id), rules)
  return penalty ? { penalty } : {}
}

/** Med `skipMs` begynder introen et stykke inde. */
export function showRoundIntro(round: Round, skipMs = 0) {
  const video = introVideo(round)
  const { videoKey } = round.config
  dispatch({
    type: 'live.set',
    patch: {
      ...progressOf(round),
      scene: 'content',
      resumeScene: null,
      defaultPoints: round.defaultPoints,
      content: { kind: 'round-intro', roundId: round.id, number: roundNumber(round.id), title: round.title, subtitle: round.subtitle, ...(video && { video, startedAt: Date.now() - skipMs }), ...penaltyOf(round), ...(hasNews(round) && { news: true as const }), ...(typeof videoKey === 'string' && { videoKey }) },
    },
  })
}

/** Springer rundens intro over og går direkte til breaking news. */
export const showNews = (round: Round) => showRoundIntro(round, newsAt(introVideo(round) ?? undefined) * 1000)

/** Rundens skærm igen efter opgaven, så hosten kan forklare reglerne. Introen er for længst slut, så hverken jingle eller nyhed spiller. */
export function showRules(round: Round) {
  const video = introVideo(round)
  dispatch({
    type: 'live.set',
    patch: {
      ...progressOf(round),
      scene: 'content',
      resumeScene: null,
      defaultPoints: round.defaultPoints,
      content: { kind: 'round-intro', roundId: round.id, number: roundNumber(round.id), title: round.title, subtitle: round.subtitle, ...(video && { video, startedAt: Date.now() - 60_000 }), ...penaltyOf(round, true), rules: true },
    },
  })
}

/** Lynrunden, hvor holdene gætter emnet, før introen afslører det. */
export function showGuess(round: Round) {
  dispatch({ type: 'live.set', patch: { ...progressOf(round), scene: 'content', resumeScene: null, defaultPoints: 1, content: publishGuess(round) } })
}

/** Åbner en runde: med gættelynen, hvis der er skrevet et hint, ellers med introen. */
export const openRound = (round: Round) => (guessHint(round) ? showGuess(round) : showRoundIntro(round))

const progressNow = () => useShow.getState().snapshot.live.progress

/** Spillepladen, hvor hosten kan forklare reglerne og vise, hvor langt man er. */
export const showMap = () => dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, content: mapAt(progressNow()) } })

/** Pladen i ro med holdene på feltet. */
export const mapAt = (at: number) => publishMap(roundsNow(), at < 0 ? {} : { at })

/** Starter introen. Spillepladen lægges klar, så skærmen viser den, når introen er færdig. */
export const introPatch = () => ({ scene: 'intro' as const, introStartedAt: Date.now(), resumeScene: null, content: publishMap(roundsNow()) })

/** Holdene rykker frem til feltet på spillepladen, det bliver valgt, og derefter starter det. */
export function goToStop(index: number) {
  const { live } = useShow.getState().snapshot
  const stop = routeNow()[index]
  if (!live.isLive || !stop) return
  const c = live.content
  if (live.scene === 'content' && c?.kind === 'map' && c.startedAt && Date.now() - c.startedAt < travelMs(routeNow()[live.progress]?.art)) return // rejsen er i gang
  const startedAt = Date.now()
  dispatch({
    type: 'live.set',
    patch: { scene: 'content', resumeScene: null, progress: index, content: publishMap(roundsNow(), { at: index, from: index - 1, startedAt }) },
  })
  if (stop.round) usePrepared.getState().select(stop.round.id, null)
  setTimeout(() => {
    const now = useShow.getState().snapshot.live
    // Har hosten skiftet skærm imens, gør vi ikke noget.
    if (!now.isLive || now.scene !== 'content' || now.content?.kind !== 'map' || now.content.startedAt !== startedAt) return
    openStop(index)
  }, travelMs(stop.art))
}

/** Starter det, der ligger på feltet: runden, Lykkehjulet eller kåringen. */
export function openStop(index: number) {
  const stop = routeNow()[index]
  if (stop?.round) openRound(stop.round)
  else if (stop?.art === 'chance') {
    dispatch({ type: 'live.set', patch: { progress: index } }) // også når hjulet åbnes uden om planen
    openWheel('chance')
  } else if (stop?.art === 'winner') dispatch({ type: 'live.set', patch: { scene: 'winner', winnerAt: Date.now(), resumeScene: null } })
}

/** Spring direkte til næste felt. Kåringen kræver bekræftelse på Næste-knappen, så den ikke sker ved et uheld. */
export function nextStop() {
  const i = progressNow() + 1
  if (routeNow()[i]?.art !== 'winner') goToStop(i)
}

const liveNow = () => useShow.getState().snapshot.live.content

/** Holdene i den rækkefølge, de står i kontrolpanelet. */
export const teamOrder = (teams: Team[]) => [...teams].sort((a, b) => a.sort - b.sort).map((t) => t.id)
const teamIds = () => teamOrder(useShow.getState().snapshot.teams)

/** Gemmer brugte felter og tur i runden, så de huskes, når pladen ikke er på skærmen. */
function saveBoard(round: Round, patch: { used?: string[]; turn?: string | null }) {
  const { content, saveRounds } = useContent.getState()
  const r = content.rounds.find((x) => x.id === round.id) ?? round
  saveRounds([{ ...r, config: { ...r.config, ...patch } }])
}

/** Holdet, der begynder en runde ud fra stillingen lige nu: det, der er bagud. */
function starter(drawn: string | null = null) {
  const { teams, events } = useShow.getState().snapshot
  const points = scoresByTeam(teams, events)
  return firstChooser(
    teams.map((t) => {
      const owned = powerupsOf(t)
      return { id: t.id, points: points.get(t.id) ?? 0, perks: POWERUP_KINDS.reduce((sum, k) => sum + owned[k], 0) }
    }),
    drawn,
  )
}

/** Hvem vælger felt nu? Er pladen helt ny, begynder holdet, der er bagud. */
function chooser(round: Round): { turn: string | null; why?: StartReason } {
  const live = liveNow()
  const turn = boardTurn(round, live, teamIds())
  if (live?.kind === 'board' && live.roundId === round.id && turn) return { turn, why: live.why }
  if (usedTiles(round, live).length > 0) return { turn: turn ?? teamIds()[0] ?? null }
  const first = starter(turn)
  return { turn: first?.teamId ?? null, why: first?.why }
}

export function showBoard(round: Round) {
  const qs = questionsOf(useContent.getState().content, round.id)
  const live = liveNow()
  const { turn, why } = chooser(round)
  dispatch({
    type: 'live.set',
    patch: { scene: 'content', resumeScene: null, defaultPoints: round.defaultPoints, content: publishBoard(round, qs, usedTiles(round, live), turn, why) },
  })
  saveBoard(round, { turn })
  usePrepared.getState().select(round.id, null)
}

/**
 * Vælg selv, hvis tur det er. Er et felt åbent, skifter kun holdet, der svarer (overtagelse);
 * næste valg af felt følger stadig den normale rækkefølge.
 */
export function setTurn(round: Round, teamId: string) {
  const live = liveNow()
  const here = live?.roundId === round.id && (live.kind === 'board' || live.kind === 'question') ? live : null
  if (here?.kind === 'board') dispatch({ type: 'live.set', patch: { content: { ...here, turn: teamId, why: undefined } } })
  // Får et hold chancen igen, tæller dets forkerte svar ikke længere.
  if (here?.kind === 'question') dispatch({ type: 'live.set', patch: { content: { ...here, turn: teamId, ...(here.missed && { missed: here.missed.filter((id) => id !== teamId) }) } } })
  if (round.kind === 'board' && here?.kind !== 'question') saveBoard(round, { turn: teamId })
}

/** Ret et felt manuelt, f.eks. hvis det blev åbnet ved en fejl. */
export function toggleUsed(round: Round, questionId: string) {
  const live = liveNow()
  const used = usedTiles(round, live)
  const next = used.includes(questionId) ? used.filter((id) => id !== questionId) : [...used, questionId]
  if (live?.roundId === round.id && (live.kind === 'board' || live.kind === 'question')) dispatch({ type: 'live.set', patch: { content: { ...live, used: next } } })
  saveBoard(round, { used: next })
}

/** Genstart af quizzen: alle felter bliver ledige igen, og det første hold begynder. */
export function clearUsedTiles() {
  const { content, saveRounds } = useContent.getState()
  const dirty = content.rounds.filter((r) => configUsed(r).length > 0 || r.config.turn)
  if (dirty.length) saveRounds(dirty.map((r) => ({ ...r, config: { ...r.config, used: [], turn: null } })))
}

/** Hvornår begyndte runden om bæltet? Springer hosten ind midt i den, begynder den nu. */
function beltStart(round: Round): number {
  const live = liveNow()
  const from = live?.roundId !== round.id ? undefined : live.kind === 'round-intro' ? live.startedAt : live.kind === 'question' ? live.beltFrom : live.kind === 'break' ? live.after?.beltFrom : undefined
  return from ?? Date.now()
}

/** Holdet har bæltet efter hovedkampen: det får det ekstra point, og bæltet fylder skærmen. */
export function awardBelt(teamId: string) {
  const live = liveNow()
  if (live?.kind !== 'question') return
  dispatch(scoreMutation(teamId, BELT_POINTS, BELT_REASON))
  dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, content: { ...live, beltWon: teamId } } })
}

export function showQuestion(round: Round, q: Question) {
  const qs = questionsOf(useContent.getState().content, round.id)
  const numbered = qs.filter((x) => !isTask(x)) // opgaver tæller ikke med som spørgsmål
  const isBoard = round.kind === 'board'
  const used = isBoard ? [...new Set([...usedTiles(round, liveNow()), q.id])] : undefined
  const opener = isBoard ? chooser(round).turn : null
  const live = publishQuestion(q, round, {
    number: numbered.findIndex((x) => x.id === q.id) + 1,
    total: numbered.length,
    step: 0,
    answered: false,
    used,
    turn: opener,
    opener,
    ...(hasBelt(round) && { beltFrom: beltStart(round), matchFrom: Date.now() }),
  })
  dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, defaultPoints: live.points, content: live } })
  if (!live.task) bindPowerups(q.id) // Double Up og Gratis gæt gemmes til et rigtigt spørgsmål
  if (used) {
    saveBoard(round, { used, turn: nextTeam(teamIds(), opener) })
    usePrepared.getState().select(round.id, null) // holdet vælger selv det næste felt
    return
  }
  // Forbered automatisk det næste spørgsmål, så hosten kan se det komme.
  const next = qs[qs.findIndex((x) => x.id === q.id) + 1]
  usePrepared.getState().select(round.id, next?.id ?? null)
}

/** Rolig pause, før spørgsmålet kommer. Det besvarede spørgsmål følger med, så pointene stadig kan gives. */
export function showBreak(round: Round, next: Question) {
  const numbered = questionsOf(useContent.getState().content, round.id).filter((x) => !isTask(x))
  const live = liveNow()
  dispatch({
    type: 'live.set',
    patch: {
      scene: 'content',
      resumeScene: null,
      content: { kind: 'break', roundId: round.id, roundTitle: round.title, nextId: next.id, number: numbered.findIndex((x) => x.id === next.id) + 1, total: numbered.length, after: live?.kind === 'question' ? { ...live, mediaPlaying: false } : null, ...(hasBelt(round) && { belt: true as const }) },
    },
  })
}

/** Omkampen, hvis der er en. */
export function findTiebreak(content: Content): { round: Round; question: Question } | null {
  const round = content.rounds.find((r) => r.enabled && isTiebreak(r))
  const question = round && questionsOf(content, round.id)[0]
  return question ? { round, question } : null
}

/** Trykker omkampen frem. Bagefter fortsætter showet, hvor det slap. */
export function showTiebreak() {
  const found = findTiebreak(useContent.getState().content)
  if (found) showQuestion(found.round, found.question)
}

/** Finder spørgsmålet og runden bag det, der er live lige nu. */
export function currentLiveQuestion(): { live: LiveQuestion; q: Question; r: Round } | null {
  const live = useShow.getState().snapshot.live.content
  if (live?.kind !== 'question') return null
  const c = useContent.getState().content
  const q = c.questions.find((x) => x.id === live.questionId)
  const r = c.rounds.find((x) => x.id === live.roundId)
  return q && r ? { live, q, r } : null
}

/** Holdet vandt opgaven: introen til Lykkehjulet spiller, og bagefter åbner hjulet af sig selv. */
export function crownTask(teamId: string) {
  const cur = currentLiveQuestion()
  if (!cur?.live.task) return
  const startedAt = Date.now()
  dispatch({
    type: 'live.set',
    patch: { scene: 'content', resumeScene: null, content: { kind: 'wheel-intro', roundId: cur.r.id, teamId, startedAt, task: { ...cur.live, turn: teamId, winner: teamId } } },
  })
  setTimeout(() => {
    const now = useShow.getState().snapshot.live
    // Har hosten skiftet skærm imens, gør vi ikke noget.
    if (now.isLive && now.scene === 'content' && now.content?.kind === 'wheel-intro' && now.content.startedAt === startedAt) openPrizeWheel()
  }, PRIZE_INTRO_SECONDS * 1000)
}

export function openPrizeWheel() {
  const live = liveNow()
  if (live?.kind === 'wheel-intro') openWheel('buzzer', live.teamId)
}

function republish(next: { step?: number; answered?: boolean; mediaPlaying?: boolean; mediaNonce?: number }) {
  const cur = currentLiveQuestion()
  if (!cur) return
  const { live, q, r } = cur
  const content = publishQuestion(q, r, {
    number: live.number,
    total: live.total,
    step: next.step ?? live.step,
    answered: next.answered ?? live.answer !== null,
    mediaPlaying: next.mediaPlaying ?? live.mediaPlaying,
    mediaNonce: next.mediaNonce ?? live.mediaNonce,
    used: live.used,
    turn: live.turn,
    opener: live.opener,
    missed: live.missed,
    beltFrom: live.beltFrom,
    matchFrom: live.matchFrom,
  })
  // I musikquizzen falder pointene, når der spilles mere af sangen.
  dispatch({ type: 'live.set', patch: { content, ...(content.points !== live.points && { defaultPoints: content.points }) } })
}

/** Skift trin. Har sangen udsnit, spilles det nye udsnit med det samme. */
export function goToStep(step: number) {
  const cur = currentLiveQuestion()
  if (!cur) return
  republish({ step, answered: false, ...(snippetsOf(cur.q).length > 0 && { mediaPlaying: true, mediaNonce: cur.live.mediaNonce + 1 }) })
}

export function prevStep() {
  const cur = currentLiveQuestion()
  if (!cur) return
  if (cur.live.answer !== null) republish({ answered: false, ...(snippetsOf(cur.q).length > 0 && { mediaPlaying: false }) })
  else if (cur.live.step > 0) goToStep(cur.live.step - 1)
}

export function revealAnswer() {
  const cur = currentLiveQuestion()
  if (!cur || cur.live.answer !== null || cur.live.task) return
  // Er sangen spillet i udsnit, får gæsterne hele sangen sammen med svaret.
  republish({ answered: true, ...(snippetsOf(cur.q).length > 0 && { mediaPlaying: true, mediaNonce: cur.live.mediaNonce + 1 }) })
}

/** Champagneflaskerne med holdenes billeder rystes og åbnes. Bagefter står stillingen fremme af sig selv. */
export const popCorks = () => dispatch({ type: 'live.set', patch: { scene: 'scoreboard', resumeScene: null, corksAt: Date.now() } })

/**
 * Lægger et andet billede over det, der er i gang: stillingen, pausen, sort skærm eller VAR-tjekket.
 * Ur og musik stopper, så intet løber videre imens. Er billedet der allerede, fjernes det igen.
 */
export function toggleOverlay(scene: 'scoreboard' | 'pause' | 'black' | 'var') {
  const { live } = useShow.getState().snapshot
  if (!live.isLive) return
  const under = isInterruption(live.scene) ? (live.resumeScene ?? 'scoreboard') : live.scene
  const content = atRest(live.content, Date.now())
  if (scene === 'scoreboard') return dispatch({ type: 'live.set', patch: { scene: live.scene === 'scoreboard' && content ? 'content' : 'scoreboard', resumeScene: null, content } })
  if (live.scene === scene) return dispatch({ type: 'live.set', patch: { scene: under, resumeScene: null } })
  dispatch({ type: 'live.set', patch: { scene, resumeScene: under, content, ...(scene === 'var' && { suspect: null }) } })
}

/** Starter VAR-tjekket. Er det i gang, fortsætter showet, hvor det slap. */
export function toggleVar() {
  const { live } = useShow.getState().snapshot
  if (!live.isLive || (live.scene === 'wheel' && isTurning(live.wheel))) return
  if (live.scene === 'winner' && Date.now() < (live.winnerAt ?? 0) + WINNER_SECONDS * 1000) return // vindersangen får lov at blive færdig
  if (isVar(live.scene)) dispatch({ type: 'live.set', patch: { scene: live.resumeScene ?? 'scoreboard', resumeScene: null } })
  else toggleOverlay('var')
}

/** Holdet, der brokker sig, kommer på forbryderfoto. Et tryk mere tager det væk igen. */
export function accuse(teamId: string) {
  const { live } = useShow.getState().snapshot
  if (isVar(live.scene)) dispatch({ type: 'live.set', patch: { suspect: live.suspect === teamId ? null : teamId } })
}

/** Dommerens afgørelse. Den kan laves om, så længe den står på skærmen. */
export function decideVar(verdict: Verdict) {
  if (isVar(useShow.getState().snapshot.live.scene)) dispatch({ type: 'live.set', patch: { scene: `var-${verdict}` } })
}

/** Fører skærmen et skridt tilbage i showet, uanset hvad der var der før. Point røres ikke. */
export function goBack() {
  const { live } = useShow.getState().snapshot
  if (!live.isLive || live.scene === 'winner' || (live.scene === 'wheel' && isTurning(live.wheel))) return
  const step = stepBefore(useStepHistory.getState().history)
  if (!step) return prevStep() // panelet er lige åbnet og kender kun det, der er på skærmen
  dispatch({ type: 'live.set', patch: restore(step, live, mapAt(-1), Date.now()) })
  rememberBoard(step.content)
  if (step.content?.roundId) usePrepared.getState().select(step.content.roundId, step.tile)
}

/** Kategoripladens brugte felter og tur følger med tilbage. */
function rememberBoard(c: LiveContent | null) {
  const round = useContent.getState().content.rounds.find((r) => r.id === c?.roundId)
  if (round?.kind !== 'board') return
  if (c?.kind === 'board') saveBoard(round, { used: c.used, turn: c.turn })
  if (c?.kind === 'question') saveBoard(round, { used: c.used, turn: nextTeam(teamIds(), c.opener ?? null) })
}

/** QR-koden til svarskiltet slås til og fra for resten af runden, også mens et spørgsmål er på skærmen. */
export function setQr(round: Round, on: boolean, q?: Question) {
  const { content, saveRounds } = useContent.getState()
  const r = content.rounds.find((x) => x.id === round.id) ?? round
  const next = { ...r, config: { ...r.config, phoneQr: qrSetting(r, on, q) } }
  saveRounds([next])
  const live = liveNow()
  if (live?.roundId !== round.id) return
  if (live.kind === 'guess') dispatch({ type: 'live.set', patch: { content: publishGuess(next) } })
  else republish({})
}

let lastPass = 0

/** Et hold svarede forkert: rødt kryds og lyd på skærmen. På kategoripladen går chancen videre til det andet hold. Point røres ikke. */
export function markWrong() {
  const cur = currentLiveQuestion()
  if (!cur || cur.live.answer !== null || cur.live.task || useShow.getState().snapshot.live.scene !== 'content') return
  const board = cur.r.kind === 'board'
  if (board && Date.now() - lastPass < 700) return // et dobbelttryk må ikke tage chancen fra begge hold
  if (board) lastPass = Date.now()
  dispatch({ type: 'live.set', patch: { content: { ...cur.live, wrong: (cur.live.wrong ?? 0) + 1, ...(board && passOn(cur.live, teamIds())) } } })
}

export function mediaControl(action: 'play' | 'pause' | 'restart') {
  const cur = currentLiveQuestion()
  if (!cur) return
  if (action === 'play') republish({ mediaPlaying: true })
  if (action === 'pause') republish({ mediaPlaying: false })
  if (action === 'restart') republish({ mediaPlaying: true, mediaNonce: cur.live.mediaNonce + 1 })
}

// ---------- Timer (fysisk runde) ----------

const liveTimer = (): LiveTimer | null => {
  const c = liveNow()
  return c?.kind === 'timer' ? c : null
}

const hasExtraTime = (round: Round, teamId: string | null) => {
  const team = useShow.getState().snapshot.teams.find((t) => t.id === teamId)
  return round.powerupsAllowed && !!team && powerupsOf(team).time > 0
}

/**
 * Viser timeren på skærmen, klar til start. Uden `turn` nulstilles uret for det samme hold.
 * Når runden begynder, er det holdet, der er bagud, som starter. Et nyt turnummer giver turen videre til næste hold. `teamId` vælger holdet manuelt.
 */
export function showTimer(round: Round, turn?: number, teamId?: string) {
  const live = liveTimer()
  const t = live?.roundId === round.id ? live : null
  const ids = teamIds()
  const current = t?.teamId && ids.includes(t.teamId) ? t.teamId : null
  const same = !!t && (turn === undefined || turn === (t.turn ?? 1))
  const first = !t && !teamId ? starter() : null
  const who = teamId ?? (first ? first.teamId : same ? (current ?? ids[0] ?? null) : nextTeam(ids, current))
  const why = first?.why ?? (same && who === current ? t?.why : undefined)
  const extra = hasExtraTime(round, who)
  const ms = roundTimerMs(round) + (extra ? EXTRA_TIME_MS : 0)
  dispatch({
    type: 'live.set',
    patch: {
      scene: 'content',
      resumeScene: null,
      defaultPoints: round.defaultPoints,
      content: {
        kind: 'timer', roundId: round.id, roundTitle: round.title, subtitle: round.subtitle, totalMs: ms, remainingMs: ms, endsAt: null,
        turn: turn ?? t?.turn ?? 1, teamId: who, extra, ...(same && t.hard && { hard: t.hard }), ...(why && { why }),
      },
    },
  })
}

/** Holdet trak det svære kort og får et Gratis gæt, også selvom de ikke gætter ordet. Et tryk mere tager det tilbage. */
export function toggleHardCard() {
  const t = liveTimer()
  const teams = useShow.getState().snapshot.teams
  const team = teams.find((x) => x.id === t?.teamId)
  if (!t || !team) return
  const had = teams.find((x) => x.id === t.hard)
  if (had) adjustPowerup(had, 'free', -1)
  if (had !== team) adjustPowerup(team, 'free', 1) // var kortet givet til det forkerte hold, flytter det med
  dispatch({ type: 'live.set', patch: { content: { ...t, hard: had === team ? undefined : team.id } } })
}

/** Start eller pause. Er tiden gået, er det næste holds tur. */
export function toggleTimer() {
  let t = liveTimer()
  if (!t) return
  const left = timerLeft(t, Date.now())
  if (t.endsAt !== null && left > 0) {
    dispatch({ type: 'live.set', patch: { content: { ...t, remainingMs: left, endsAt: null } } })
    return
  }
  const { roundId } = t
  const round = useContent.getState().content.rounds.find((r) => r.id === roundId)
  if (left === 0 && round) showTimer(round, (t.turn ?? 1) + 1)
  // Vandt holdet Ekstra tid, mens uret stod klar, skal den også med.
  else if (round && !t.extra && t.remainingMs === roundTimerMs(round) && hasExtraTime(round, t.teamId ?? null)) showTimer(round)
  t = liveTimer() ?? t
  const remainingMs = t.remainingMs || t.totalMs
  dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, content: { ...t, remainingMs, endsAt: Date.now() + remainingMs } } })
}

/** Læg tid til eller træk fra, også mens uret kører. */
export function adjustTimer(deltaMs: number) {
  const t = liveTimer()
  if (!t) return
  const now = Date.now()
  const remainingMs = Math.max(0, timerLeft(t, now) + deltaMs)
  const running = t.endsAt !== null && timerLeft(t, now) > 0
  dispatch({
    type: 'live.set',
    patch: { content: { ...t, totalMs: Math.max(t.totalMs, remainingMs), remainingMs, endsAt: running ? now + remainingMs : null } },
  })
}
