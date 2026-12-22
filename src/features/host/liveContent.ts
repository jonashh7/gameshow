import { configUsed, publishBoard, publishQuestion, revealSteps, usedTiles, type LiveQuestion, type Question, type Round } from '../../core/content'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { useShow } from '../../core/store'
import { usePrepared } from './prepared'

/** Handlinger der sender rundeindhold til skærmen. Al publicering går gennem publishQuestion. */

const dispatch = (...a: Parameters<ReturnType<typeof useShow.getState>['dispatch']>) => useShow.getState().dispatch(...a)

export function roundNumber(roundId: string): number {
  const enabled = roundsSorted(useContent.getState().content).filter((r) => r.enabled)
  return enabled.findIndex((r) => r.id === roundId) + 1
}

export function showRoundIntro(round: Round) {
  dispatch({
    type: 'live.set',
    patch: {
      scene: 'content',
      resumeScene: null,
      defaultPoints: round.defaultPoints,
      content: { kind: 'round-intro', roundId: round.id, number: roundNumber(round.id), title: round.title, subtitle: round.subtitle },
    },
  })
}

const liveNow = () => useShow.getState().snapshot.live.content

/** Gemmer de brugte felter i runden, så de huskes, når pladen ikke er på skærmen. */
function saveUsed(round: Round, used: string[]) {
  const { content, saveRounds } = useContent.getState()
  const r = content.rounds.find((x) => x.id === round.id) ?? round
  saveRounds([{ ...r, config: { ...r.config, used } }])
}

export function showBoard(round: Round) {
  const qs = questionsOf(useContent.getState().content, round.id)
  dispatch({
    type: 'live.set',
    patch: { scene: 'content', resumeScene: null, defaultPoints: round.defaultPoints, content: publishBoard(round, qs, usedTiles(round, liveNow())) },
  })
  usePrepared.getState().select(round.id, null)
}

/** Ret et felt manuelt, f.eks. hvis det blev åbnet ved en fejl. */
export function toggleUsed(round: Round, questionId: string) {
  const live = liveNow()
  const used = usedTiles(round, live)
  const next = used.includes(questionId) ? used.filter((id) => id !== questionId) : [...used, questionId]
  if (live?.roundId === round.id && live.kind !== 'round-intro') dispatch({ type: 'live.set', patch: { content: { ...live, used: next } } })
  saveUsed(round, next)
}

/** Genstart af quizzen: alle felter på alle plader bliver ledige igen. */
export function clearUsedTiles() {
  const { content, saveRounds } = useContent.getState()
  const dirty = content.rounds.filter((r) => configUsed(r).length > 0)
  if (dirty.length) saveRounds(dirty.map((r) => ({ ...r, config: { ...r.config, used: [] } })))
}

export function showQuestion(round: Round, q: Question) {
  const qs = questionsOf(useContent.getState().content, round.id)
  const isBoard = round.kind === 'board'
  const used = isBoard ? [...new Set([...usedTiles(round, liveNow()), q.id])] : undefined
  const live = publishQuestion(q, round, {
    number: qs.findIndex((x) => x.id === q.id) + 1,
    total: qs.length,
    step: 0,
    answered: false,
    used,
  })
  dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null, defaultPoints: live.points, content: live } })
  if (used) {
    saveUsed(round, used)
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
  })
  dispatch({ type: 'live.set', patch: { content } })
}

/** Næste trin: næste ledetråd/zoom, så svaret, og i kategorirunden tilbage til pladen. */
export function nextStep() {
  const cur = currentLiveQuestion()
  if (!cur) return
  if (cur.live.answer !== null) {
    if (cur.r.kind === 'board') showBoard(cur.r)
    return
  }
  if (cur.live.step < revealSteps(cur.q)) republish({ step: cur.live.step + 1 })
  else republish({ answered: true })
}

export function prevStep() {
  const cur = currentLiveQuestion()
  if (!cur) return
  if (cur.live.answer !== null) republish({ answered: false })
  else if (cur.live.step > 0) republish({ step: cur.live.step - 1 })
}

export function revealAnswer() {
  republish({ answered: true })
}

export function hideAnswer() {
  republish({ answered: false })
}

export function mediaControl(action: 'play' | 'pause' | 'restart') {
  const cur = currentLiveQuestion()
  if (!cur) return
  if (action === 'play') republish({ mediaPlaying: true })
  if (action === 'pause') republish({ mediaPlaying: false })
  if (action === 'restart') republish({ mediaPlaying: true, mediaNonce: cur.live.mediaNonce + 1 })
}
