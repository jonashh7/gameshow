import { Check, ChevronLeft, ChevronRight, Clapperboard, Eye, EyeOff, FerrisWheel, LayoutGrid, Lightbulb, Newspaper, Play, RotateCcw, Send, Timer } from 'lucide-react'
import { useEffect } from 'react'
import { Link } from 'react-router'
import { boardQuestions, guessHint, hasNews, introVideo, isTask, isTiebreak, roundTimerMs, usedTiles, type Question, type Round } from '../../core/content'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { route } from '../../core/map'
import { useShow } from '../../core/store'
import { formatTimer } from '../../core/useTimerLeft'
import { adjustTimer, currentLiveQuestion, goToStop, openStop, prevStep, revealAnswer, showBoard, showGuess, showNews, showQuestion, showRoundIntro, showTimer, toggleUsed } from './liveContent'
import { usePrepared } from './prepared'
import { mediaLabel, QuestionDetails } from './QuestionDetails'

/** Fanen til Lykkehjulet, der ikke er en runde med spørgsmål. */
const WHEEL_TAB = 'lykkehjulet'

/** Reserven: gå til en hvilken som helst runde eller et spørgsmål, hvis aftenen afviger fra planen. */
export function RoundsPanel({ showId }: { showId: string }) {
  const content = useContent((s) => s.content)
  const loading = useContent((s) => s.loading)
  const live = useShow((s) => s.snapshot.live)
  const { roundId, questionId, select } = usePrepared()

  const rounds = roundsSorted(content).filter((r) => r.enabled && !isTiebreak(r))
  const stops = route(rounds)
  const wheelStop = stops.findIndex((s) => s.art === 'chance')
  const onWheel = roundId === WHEEL_TAB && wheelStop >= 0
  const round = onWheel ? undefined : (rounds.find((r) => r.id === roundId) ?? rounds[0])
  const questions = round ? questionsOf(content, round.id) : []
  const prepared = questions.find((q) => q.id === questionId) ?? null
  const liveQ = live.content?.kind === 'question' ? live.content : null

  // Vælg den runde, der er på skærmen, eller den første.
  const liveRoundId = live.content?.roundId
  useEffect(() => {
    if (!roundId && rounds[0]) select(liveRoundId || rounds[0].id, null) // '' når spillepladen eller hjulet er på
  }, [roundId, rounds, select, liveRoundId])
  const liveRound = rounds.find((r) => r.id === liveRoundId)

  if (rounds.length === 0) {
    return (
      <section className="card flex flex-col gap-3">
        <h2 className="text-lg font-extrabold">Runder</h2>
        <p className="text-white/60">{loading ? 'Henter indhold…' : 'Der er ingen runder endnu.'}</p>
        <Link to={`/host/${showId}/indhold`} className="btn btn-pink">
          Opret runder og spørgsmål
        </Link>
      </section>
    )
  }

  return (
    <section className="card flex flex-col gap-3">
      <nav aria-label="Runder" className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 lg:flex-wrap">
        {stops.map(({ round: r, title, art }) =>
          r ? (
            <button
              key={r.id}
              className={`btn tone c-cyan min-h-10 shrink-0 px-3 text-sm ${r.id === round?.id ? 'is-on' : ''}`}
              onClick={() => select(r.id, null)}
            >
              {rounds.indexOf(r) + 1}. {r.title || 'Uden navn'}
              {live.content?.roundId === r.id && <span className="ml-2 size-2 rounded-full bg-red-500" />}
            </button>
          ) : (
            art === 'chance' && (
              <button key={art} className={`btn tone c-yellow min-h-10 shrink-0 px-3 text-sm ${onWheel ? 'is-on' : ''}`} onClick={() => select(WHEEL_TAB, null)}>
                <FerrisWheel size={16} /> {title}
                {live.scene === 'wheel' && live.wheel.mode === 'chance' && <span className="ml-2 size-2 rounded-full bg-red-500" />}
              </button>
            )
          ),
        )}
      </nav>

      {onWheel && <WheelRound index={wheelStop} title={stops[wheelStop].title} />}

      {round && (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 className="text-2xl font-black">{round.title || 'Uden navn'}</h2>
            {!guessHint(round) && (
              <button className="btn tone c-purple min-h-10 text-sm" disabled={!live.isLive} onClick={() => showRoundIntro(round)}>
                <Clapperboard size={18} /> {introVideo(round) ? 'Spil introvideo' : 'Vis rundeintro'}
              </button>
            )}
            {hasNews(round) && (
              <button className="btn tone c-red min-h-10 text-sm" disabled={!live.isLive} onClick={() => showNews(round)}>
                <Newspaper size={18} /> Breaking news
              </button>
            )}
            <span className="text-sm text-white/50">
              {Number(round.config.maxPoints) > 1 ? `1-${Number(round.config.maxPoints)}` : round.defaultPoints} point
              {!round.powerupsAllowed && ' · ingen power-ups'}
            </span>
            <Link to={`/host/${showId}/indhold`} className="ml-auto text-sm text-white/60 underline">
              Redigér
            </Link>
          </div>

          {liveRound && liveRound.id !== round.id && live.isLive && (
            <button className="btn tone c-red min-h-10 justify-between text-sm" onClick={() => select(liveRound.id, null)}>
              <span>På skærmen: {liveRound.title}</span>
              <span className="flex items-center">
                Gå til runden <ChevronRight size={18} />
              </span>
            </button>
          )}
          {guessHint(round) && <GuessControls round={round} />}
          {liveQ?.roundId === round.id && <LiveCorrections />}

          {round.kind === 'sequence' ? (
            <>
              {prepared && prepared.id !== liveQ?.questionId && <PreparedCard round={round} q={prepared} index={questions.indexOf(prepared)} />}
              <ol className="flex max-h-72 flex-col gap-1 overflow-y-auto">
                {questions.length === 0 && <li className="text-white/50">Ingen spørgsmål i runden.</li>}
                {questions.map((q, i) => (
                  <li key={q.id}>
                    <button
                      className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${
                        q.id === prepared?.id ? 'bg-neon-purple/30 ring-1 ring-neon-purple' : 'bg-black/20 hover:bg-white/10'
                      }`}
                      onClick={() => select(round.id, q.id)}
                    >
                      <span className="w-6 text-white/50 tabular-nums">{i + 1}</span>
                      <span className="min-w-0 flex-1 truncate">{q.prompt || mediaLabel(q) || 'Tomt spørgsmål'}</span>
                      {liveQ?.questionId === q.id && <span className="rounded bg-red-600 px-2 text-xs font-bold">LIVE</span>}
                    </button>
                  </li>
                ))}
              </ol>
            </>
          ) : round.kind === 'board' ? (
            <BoardFixes round={round} questions={questions} />
          ) : (
            <TimerFixes round={round} />
          )}
        </>
      )}
    </section>
  )
}

/** Lykkehjulet har ingen spørgsmål, men kan startes herfra som enhver anden runde. */
function WheelRound({ index, title }: { index: number; title: string }) {
  const isLive = useShow((s) => s.snapshot.live.isLive)
  return (
    <>
      <h2 className="text-2xl font-black">{title}</h2>
      <p className="text-sm text-white/60">Gæsterne ser først hjulet, når det springer frem på spillepladen. Næste-knappen fører bagefter videre til den næste runde.</p>
      <button className="btn tone c-pink solid" disabled={!isLive} onClick={() => goToStop(index)}>
        <Clapperboard size={18} /> Start med overraskelsen
      </button>
      <button className="btn tone c-yellow" disabled={!isLive} onClick={() => openStop(index)}>
        <FerrisWheel size={18} /> Gå direkte til hjulet
      </button>
      {!isLive && <p className="text-sm text-white/50">Gå live for at teste hjulet.</p>}
    </>
  )
}

/** Gættelynen: 1) vis hintet, 2) spil introen, der afslører emnet, 3) giv point til dem, der gættede rigtigt. */
function GuessControls({ round }: { round: Round }) {
  const live = useShow((s) => s.snapshot.live)
  const c = live.content?.roundId === round.id ? live.content : null
  const guessing = c?.kind === 'guess'
  if (c?.kind === 'question') return null
  return (
    <div className={`flex flex-col gap-2 rounded-xl border p-3 ${c ? 'border-red-500/60 bg-red-500/10' : 'border-white/15 bg-black/20'}`}>
      <div className="text-xs font-semibold tracking-widest text-white/50 uppercase">Gæt emnet · 1 point</div>
      {c && <ShowAgain />}
      <p className="text-lg font-bold">”{guessHint(round)}”</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <button className={`btn tone c-yellow ${c ? '' : 'solid'}`} disabled={!live.isLive} onClick={() => showGuess(round)}>
          <Lightbulb size={18} /> {guessing ? 'Hintet er på skærmen' : 'Vis hintet'}
        </button>
        <button className={`btn tone c-purple ${guessing ? 'solid' : ''}`} disabled={!live.isLive} onClick={() => showRoundIntro(round)}>
          <Play size={18} /> Afslør med introen
        </button>
      </div>
    </div>
  )
}

/** Det næste spørgsmål. Kun hosten ser det, indtil det sendes. */
function PreparedCard({ round, q, index }: { round: Round; q: Question; index: number }) {
  const isLive = useShow((s) => s.snapshot.live.isLive)
  return (
    <div className="rounded-xl border border-neon-purple/50 bg-neon-purple/10 p-3">
      <div className="mb-1 text-xs font-semibold tracking-widest text-white/50 uppercase">
        {isTask(q) ? 'Klar · opgave' : `Klar · spørgsmål ${index + 1}`}
      </div>
      <QuestionDetails round={round} q={q} compact />
      <button className="btn tone c-pink mt-3 w-full" disabled={!isLive} onClick={() => showQuestion(round, q)} title="Genvej: N">
        <Send size={20} /> Send til skærm
      </button>
    </div>
  )
}

/** Er pointtavlen, pausen eller andet fremme, kan runden hentes tilbage herfra. */
function ShowAgain() {
  const live = useShow((s) => s.snapshot.live)
  const dispatch = useShow((s) => s.dispatch)
  if (!live.isLive || live.scene === 'content') return null
  return (
    <button className="btn tone c-yellow my-2 w-full" onClick={() => dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null } })} title="Genvej: R">
      <Eye size={18} /> Ikke på skærmen lige nu. Vis igen
    </button>
  )
}

/** Rettelser til det, der er på skærmen: et skridt tilbage, skjul svaret, eller spring direkte til det. */
function LiveCorrections() {
  useContent((s) => s.content) // tegnes igen, når indholdet er hentet
  useShow((s) => s.snapshot.live)
  const cur = currentLiveQuestion()
  if (!cur || cur.live.task) return null
  const { live: lq, q } = cur
  const answered = lq.answer !== null
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-red-500/60 bg-red-500/10 p-3">
      <p className="min-w-0 truncate text-sm font-semibold">På skærmen: {q.prompt || mediaLabel(q)}</p>
      <div className="flex flex-wrap gap-2">
        <button className="btn tone c-slate flex-1" onClick={prevStep} disabled={!answered && lq.step === 0} title="Genvej: ←">
          {answered ? <EyeOff size={18} /> : <ChevronLeft size={18} />} {answered ? 'Skjul svar' : 'Et skridt tilbage'}
        </button>
        {!answered && (
          <button className="btn tone c-green flex-1" onClick={revealAnswer} title="Genvej: A">
            <Eye size={18} /> Vis svar med det samme
          </button>
        )}
      </div>
    </div>
  )
}

/** Kategoripladen: hent pladen frem igen, eller ret, hvilke felter der er brugt. */
function BoardFixes({ round, questions }: { round: Round; questions: Question[] }) {
  const live = useShow((s) => s.snapshot.live)
  const tiles = boardQuestions(questions)
  const used = usedTiles(round, live.content)
  if (tiles.length === 0) return <p className="text-white/50">Ingen felter endnu. Tilføj dem under Redigér.</p>
  return (
    <>
      <button className="btn tone c-cyan" disabled={!live.isLive} onClick={() => showBoard(round)}>
        <LayoutGrid size={18} /> Vis pladen på skærmen
      </button>
      <p className="text-sm text-white/60">Tryk på et felt for at gøre det brugt eller ledigt igen:</p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((q, i) => {
          const isUsed = used.includes(q.id)
          return (
            <button key={q.id} className={`btn tone text-sm ${isUsed ? 'c-slate opacity-60' : 'c-purple'}`} aria-pressed={isUsed} onClick={() => toggleUsed(round, q.id)}>
              {isUsed && <Check size={16} className="shrink-0" />}
              <span className={`min-w-0 break-words ${isUsed ? 'line-through' : ''}`}>{q.category || `Felt ${i + 1}`}</span>
            </button>
          )
        })}
      </div>
    </>
  )
}

/** Uret: hent det frem, nulstil det, eller ret tiden. */
function TimerFixes({ round }: { round: Round }) {
  const live = useShow((s) => s.snapshot.live)
  const onAir = live.content?.kind === 'timer' && live.content.roundId === round.id
  return (
    <div className="grid grid-cols-3 gap-2">
      <button className="btn tone c-cyan col-span-3" disabled={!live.isLive} onClick={() => showTimer(round)}>
        {onAir ? <RotateCcw size={18} /> : <Timer size={18} />} {onAir ? 'Nulstil uret' : `Vis uret på skærmen (${formatTimer(roundTimerMs(round))})`}
      </button>
      {onAir && (
        <>
          <button className="btn tone c-slate" onClick={() => adjustTimer(-10_000)}>
            −10 s
          </button>
          <button className="btn tone c-slate col-span-2" onClick={() => adjustTimer(10_000)}>
            +10 s
          </button>
        </>
      )}
    </div>
  )
}
