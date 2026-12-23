import { boardTurn, roundTimerMs, timerLeft, configUsed, introVideo, guessHint, publishGuess, nextTeam, publishBoard, publishQuestion, revealSteps, snippetsOf, usedTiles, type LiveQuestion, type LiveTimer, type Question, type Round } from '../../core/content'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { publishMap, route } from '../../core/map'
import { privateVideoLink } from '../../core/privateVideo'
import { useShow } from '../../core/store'
import { supabase } from '../../core/supabase'
import type { Team } from '../../core/types'
import { usePrepared } from './prepared'
import { bindDoubleUp, openWheel } from './wheelActions'

/** Handlinger der sender rundeindhold til skærmen. Al publicering går gennem publishQuestion. */

const dispatch = (...a: Parameters<ReturnType<typeof useShow.getState>['dispatch']>) => useShow.getState().dispatch(...a)

export function roundNumber(roundId: string): number {
  const enabled = roundsSorted(useContent.getState().content).filter((r) => r.enabled)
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

/** Skifter, når hosten går videre, så et sent svar om videoen ikke trækker skærmen tilbage. */
const sceneKey = () => {
  const { scene, content } = useShow.getState().snapshot.live
  return JSON.stringify([scene, content?.kind, content?.roundId])
}

let fetchingLink = false

/** Finalen kan have en privat video; så hentes et kortvarigt link til skærmen, før introen starter. */
export function showRoundIntro(round: Round) {
  if (introVideo(round) !== 'finale' || !supabase) return startRoundIntro(round)
  if (fetchingLink) return
  fetchingLink = true
  const before = sceneKey()
  void privateVideoLink(supabase, useShow.getState().snapshot.showId, 'finale').then((url) => {
    fetchingLink = false
    if (sceneKey() === before) startRoundIntro(round, url)
  })
}

function startRoundIntro(round: Round, videoUrl: string | null = null) {
  const video = introVideo(round)
  dispatch({
    type: 'live.set',
    patch: {
      ...progressOf(round),
      scene: 'content',
      resumeScene: null,
      defaultPoints: round.defaultPoints,
      content: { kind: 'round-intro', roundId: round.id, number: roundNumber(round.id), title: round.title, subtitle: round.subtitle, ...(video && { video, startedAt: Date.now() }), ...(videoUrl && { videoUrl }) },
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
export function showMap() {
  const at = progressNow()
  dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, content: publishMap(roundsNow(), at < 0 ? {} : { at }) } })
}

/** Starter introen. Spillepladen lægges klar, så skærmen viser den, når introen er færdig. */
export const introPatch = () => ({ scene: 'intro' as const, introStartedAt: Date.now(), resumeScene: null, content: publishMap(roundsNow()) })

/** Så længe vises rejsen på spillepladen, før rundens intro starter. */
export const TRAVEL_MS = 5200

/** Holdene rykker frem til feltet på spillepladen, det bliver valgt, og derefter starter det. */
export function goToStop(index: number) {
  const { live } = useShow.getState().snapshot
  const stop = routeNow()[index]
  if (!live.isLive || !stop) return
  const c = live.content
  if (live.scene === 'content' && c?.kind === 'map' && c.startedAt && Date.now() - c.startedAt < TRAVEL_MS) return // rejsen er i gang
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
    if (stop.round) openRound(stop.round)
    else if (stop.art === 'chance') openWheel('chance')
    else if (stop.art === 'winner') dispatch({ type: 'live.set', patch: { scene: 'winner', winnerAt: Date.now(), resumeScene: null } })
  }, TRAVEL_MS)
}

/** Videre til næste felt fra tastaturet. Kåringen kræver knappen, så den ikke sker ved et uheld. */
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

export function showBoard(round: Round) {
  const qs = questionsOf(useContent.getState().content, round.id)
  const live = liveNow()
  const turn = boardTurn(round, live, teamIds())
  dispatch({
    type: 'live.set',
    patch: { scene: 'content', resumeScene: null, defaultPoints: round.defaultPoints, content: publishBoard(round, qs, usedTiles(round, live), turn) },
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
  if (here) dispatch({ type: 'live.set', patch: { content: { ...here, turn: teamId } } })
  if (here?.kind !== 'question') saveBoard(round, { turn: teamId })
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

export function showQuestion(round: Round, q: Question) {
  const qs = questionsOf(useContent.getState().content, round.id)
  const isBoard = round.kind === 'board'
  const used = isBoard ? [...new Set([...usedTiles(round, liveNow()), q.id])] : undefined
  const opener = isBoard ? boardTurn(round, liveNow(), teamIds()) : null
  const live = publishQuestion(q, round, {
    number: qs.findIndex((x) => x.id === q.id) + 1,
    total: qs.length,
    step: 0,
    answered: false,
    used,
    turn: opener,
    opener,
  })
  dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, defaultPoints: live.points, content: live } })
  bindDoubleUp(q.id)
  if (used) {
    saveBoard(round, { used, turn: nextTeam(teamIds(), opener) })
    usePrepared.getState().select(round.id, null) // holdet vælger selv det næste felt
    return
  }
  // Forbered automatisk det næste spørgsmål, så hosten kan se det komme.
  const next = qs[qs.findIndex((x) => x.id === q.id) + 1]
  usePrepared.getState().select(round.id, next?.id ?? null)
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

/** Næste trin: næste ledetråd/zoom, så svaret, og i kategorirunden tilbage til pladen. */
export function nextStep() {
  const cur = currentLiveQuestion()
  if (!cur) return
  if (cur.live.answer !== null) {
    if (cur.r.kind === 'board') showBoard(cur.r)
    return
  }
  if (cur.live.step < revealSteps(cur.q)) goToStep(cur.live.step + 1)
  else revealAnswer()
}

export function prevStep() {
  const cur = currentLiveQuestion()
  if (!cur) return
  if (cur.live.answer !== null) republish({ answered: false, ...(snippetsOf(cur.q).length > 0 && { mediaPlaying: false }) })
  else if (cur.live.step > 0) goToStep(cur.live.step - 1)
}

export function revealAnswer() {
  const cur = currentLiveQuestion()
  if (!cur || cur.live.answer !== null) return
  // Er sangen spillet i udsnit, får gæsterne hele sangen sammen med svaret.
  republish({ answered: true, ...(snippetsOf(cur.q).length > 0 && { mediaPlaying: true, mediaNonce: cur.live.mediaNonce + 1 }) })
}

/** Et hold svarede forkert: rødt kryds og lyd på skærmen. Point og spørgsmål røres ikke. */
export function markWrong() {
  const cur = currentLiveQuestion()
  if (!cur || cur.live.answer !== null || useShow.getState().snapshot.live.scene !== 'content') return
  dispatch({ type: 'live.set', patch: { content: { ...cur.live, wrong: (cur.live.wrong ?? 0) + 1 } } })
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

/** Viser timeren på skærmen, klar til start. Bruges også til at nulstille. */
export function showTimer(round: Round) {
  const ms = roundTimerMs(round)
  dispatch({
    type: 'live.set',
    patch: {
      scene: 'content',
      resumeScene: null,
      defaultPoints: round.defaultPoints,
      content: { kind: 'timer', roundId: round.id, roundTitle: round.title, subtitle: round.subtitle, totalMs: ms, remainingMs: ms, endsAt: null },
    },
  })
}

/** Start eller pause. Er tiden gået, begynder en ny omgang forfra. */
export function toggleTimer() {
  const t = liveTimer()
  if (!t) return
  const now = Date.now()
  const left = timerLeft(t, now)
  if (t.endsAt !== null && left > 0) {
    dispatch({ type: 'live.set', patch: { content: { ...t, remainingMs: left, endsAt: null } } })
    return
  }
  const remainingMs = left > 0 ? left : t.totalMs
  dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, content: { ...t, remainingMs, endsAt: now + remainingMs } } })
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
