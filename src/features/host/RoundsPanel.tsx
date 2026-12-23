import { X, Lightbulb, Check, ChevronLeft, ChevronRight, Clapperboard, Eye, EyeOff, LayoutGrid, Pause, Play, RotateCcw, Send, Timer } from 'lucide-react'
import { useEffect, useRef, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { boardQuestions, boardTurn, configUsed, guessHint, introVideo, nextTeam, pointsFor, revealSteps, snippetLabel, snippetsOf, roundTimerMs, usedTiles, type Question, type Round } from '../../core/content'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { useShow } from '../../core/store'
import { formatTimer, useTimerLeft } from '../../core/useTimerLeft'
import {
  adjustTimer,
  currentLiveQuestion,
  goToStep,
  mediaControl,
  nextStep,
  prevStep,
  revealAnswer,
  setTurn,
  showBoard,
  showQuestion,
  markWrong,
  goToStop,
  routeNow,
  showGuess,
  showRoundIntro,
  showTimer,
  teamOrder,
  toggleTimer,
  toggleUsed,
} from './liveContent'
import { usePrepared } from './prepared'
import { PrivateVideoPicker } from './PrivateVideoPicker'
import { QuickPoints } from './QuickPoints'

export function RoundsPanel({ showId }: { showId: string }) {
  const content = useContent((s) => s.content)
  const loading = useContent((s) => s.loading)
  const live = useShow((s) => s.snapshot.live)
  const { roundId, questionId, select } = usePrepared()

  const rounds = roundsSorted(content).filter((r) => r.enabled)
  const round = rounds.find((r) => r.id === roundId) ?? rounds[0]
  const questions = round ? questionsOf(content, round.id) : []
  const prepared = questions.find((q) => q.id === questionId) ?? null
  const liveQ = live.content?.kind === 'question' ? live.content : null

  // Vælg den runde, der er på skærmen, eller den første.
  const liveRoundId = live.content?.roundId
  useEffect(() => {
    if (!roundId && rounds[0]) select(liveRoundId ?? rounds[0].id, null)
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
        {rounds.map((r, i) => (
          <button
            key={r.id}
            className={`btn tone c-cyan min-h-10 shrink-0 px-3 text-sm ${r.id === round?.id ? 'is-on' : ''}`}
            onClick={() => select(r.id, null)}
          >
            {i + 1}. {r.title || 'Uden navn'}
            {live.content?.roundId === r.id && <span className="ml-2 size-2 rounded-full bg-red-500" />}
          </button>
        ))}
      </nav>

      {round && (
        <>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <h2 className="text-2xl font-black">{round.title || 'Uden navn'}</h2>
            {!guessHint(round) && (
              <button className="btn tone c-purple min-h-10 text-sm" disabled={!live.isLive} onClick={() => showRoundIntro(round)}>
                <Clapperboard size={18} /> {introVideo(round) ? 'Spil introvideo' : 'Vis rundeintro'}
              </button>
            )}
            <span className="text-sm text-white/50">
              {round.defaultPoints} point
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
          {introVideo(round) === 'finale' && live.content?.roundId !== round.id && <PrivateVideoPicker showId={showId} name="finale" />}
          {liveQ?.roundId === round.id && <LiveQuestionCard />}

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
            <BoardControls round={round} questions={questions} prepared={prepared} />
          ) : (
            <TimerControls round={round} />
          )}
        </>
      )}
    </section>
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
      {c?.kind === 'round-intro' && (
        <>
          <p className="text-sm text-white/70">Giv nu 1 point til hvert hold, der gættede rigtigt.</p>
          <QuickPoints />
        </>
      )}
    </div>
  )
}

/** Kategoripladen: tryk på det felt, holdet vælger, tjek spørgsmålet, og send det til skærmen. */
function BoardControls({ round, questions, prepared }: { round: Round; questions: Question[]; prepared: Question | null }) {
  const { live, teams } = useShow((s) => s.snapshot)
  const mirrorRound = useContent((s) => s.mirrorRound)
  const { select } = usePrepared()
  const tiles = boardQuestions(questions)
  const used = usedTiles(round, live.content)
  const boardOnAir = live.content?.kind === 'board' && live.content.roundId === round.id

  const ids = teamOrder(teams)
  const liveQ = live.content?.kind === 'question' && live.content.roundId === round.id ? live.content : null
  const turn = boardTurn(round, live.content, ids)
  // Det, der skal huskes, hvis hosten går til en anden runde: efter et åbent felt er det næste hold.
  const savedTurn = liveQ ? nextTeam(ids, liveQ.opener ?? null) : turn

  // En anden host-enhed kan have åbnet felter eller skiftet tur. Husk det også her.
  const usedKey = used.join()
  useEffect(() => {
    if (configUsed(round).join() !== usedKey || (round.config.turn ?? null) !== savedTurn)
      mirrorRound({ ...round, config: { ...round.config, used: usedKey ? usedKey.split(',') : [], turn: savedTurn } })
  }, [round, usedKey, savedTurn, mirrorRound])

  if (tiles.length === 0) return <p className="text-white/50">Ingen felter endnu. Tilføj dem under Redigér indhold.</p>

  return (
    <>
      <button className={`btn tone c-cyan ${boardOnAir ? 'is-on' : ''}`} disabled={!live.isLive} onClick={() => showBoard(round)}>
        <LayoutGrid size={18} /> {boardOnAir ? 'Pladen er på skærmen' : 'Vis pladen på skærmen'}
      </button>
      {!liveQ && <TurnPicker label="Hvem vælger felt?" active={turn} onPick={(id) => setTurn(round, id)} />}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {tiles.map((q, i) => {
          const isUsed = used.includes(q.id)
          return (
            <button
              key={q.id}
              className={`btn tone min-h-16 text-sm ${isUsed ? 'c-slate opacity-50' : 'c-purple'} ${q.id === prepared?.id ? 'is-on' : ''}`}
              onClick={() => select(round.id, q.id)}
            >
              {isUsed && <Check size={16} className="shrink-0" />}
              <span className={`min-w-0 break-words ${isUsed ? 'line-through' : ''}`}>{q.category || `Felt ${i + 1}`}</span>
            </button>
          )
        })}
      </div>
      {prepared && tiles.includes(prepared) && (
        <>
          <PreparedCard round={round} q={prepared} index={tiles.indexOf(prepared)} />
          <button className="btn btn-ghost" onClick={() => toggleUsed(round, prepared.id)}>
            {used.includes(prepared.id) ? 'Gør feltet ledigt igen' : 'Markér feltet som brugt'}
          </button>
        </>
      )}
    </>
  )
}

/** Nedtælling til fysiske runder som Kort sagt. */
function TimerControls({ round }: { round: Round }) {
  const live = useShow((s) => s.snapshot.live)
  const t = live.content?.kind === 'timer' && live.content.roundId === round.id ? live.content : null
  const left = useTimerLeft(t)

  if (!t)
    return (
      <button className="btn tone c-cyan solid text-lg" disabled={!live.isLive} onClick={() => showTimer(round)}>
        <Timer size={20} /> Vis timer på skærmen ({formatTimer(roundTimerMs(round))})
      </button>
    )

  const running = t.endsAt !== null && left > 0
  const label = running ? 'Pause' : left === 0 ? 'Ny omgang' : left < t.totalMs ? 'Fortsæt' : 'Start'
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-red-500/60 bg-red-500/10 p-3">
      <ShowAgain />
      <div role="timer" className={`text-center text-7xl font-black tabular-nums ${left <= 10_000 ? 'text-red-400' : ''}`}>
        {formatTimer(left)}
      </div>
      <button className={`btn tone solid min-h-16 text-xl ${running ? 'c-orange' : 'c-green'}`} disabled={!live.isLive} onClick={toggleTimer} title="Genvej: mellemrum">
        {running ? <Pause size={24} /> : <Play size={24} />} {label}
      </button>
      <div className="grid grid-cols-3 gap-2">
        <button className="btn tone c-slate" onClick={() => adjustTimer(-10_000)}>
          −10 s
        </button>
        <button className="btn tone c-slate" onClick={() => adjustTimer(10_000)}>
          +10 s
        </button>
        <button className="btn tone c-slate" onClick={() => showTimer(round)}>
          <RotateCcw size={18} /> Nulstil
        </button>
      </div>
      <QuickPoints />
    </div>
  )
}

/** Tydelig visning af, hvis tur det er. Tryk på et hold for at give det turen. */
function TurnPicker({ label, active, onPick }: { label: string; active: string | null; onPick: (teamId: string) => void }) {
  const teams = useShow((s) => s.snapshot.teams)
  if (teams.length === 0) return <p className="text-sm text-white/50">Tilføj hold for at vise, hvis tur det er.</p>
  return (
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold tracking-widest text-white/50 uppercase">{label}</span>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {teamOrder(teams).map((id) => {
          const t = teams.find((x) => x.id === id)!
          return (
            <button
              key={id}
              aria-pressed={id === active}
              className={`btn tone min-w-0 ${id === active ? 'is-on' : ''}`}
              style={{ '--c': t.color } as CSSProperties}
              onClick={() => onPick(id)}
            >
              <span className="truncate">{t.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}

/** Det næste spørgsmål. Kun hosten ser det, indtil det sendes. */
function PreparedCard({ round, q, index }: { round: Round; q: Question; index: number }) {
  const isLive = useShow((s) => s.snapshot.live.isLive)
  // Mens et spørgsmål er på skærmen, er knappen nedtonet, så den store knap i det røde kort er den tydelige.
  const busy = useShow((s) => s.snapshot.live.content?.kind === 'question')
  const ref = useRef<HTMLDivElement>(null)
  const isBoard = round.kind === 'board'
  useEffect(() => {
    if (isBoard) ref.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [isBoard, q.id])
  return (
    <div ref={ref} className="rounded-xl border border-neon-purple/50 bg-neon-purple/10 p-3">
      <div className="mb-1 text-xs font-semibold tracking-widest text-white/50 uppercase">
        {isBoard ? `Valgt felt · ${q.category || index + 1}` : `Klar · spørgsmål ${index + 1}`}
      </div>
      <QuestionDetails round={round} q={q} compact />
      <button className={`btn tone c-pink mt-3 w-full text-lg ${busy ? '' : 'solid'}`} disabled={!isLive} onClick={() => showQuestion(round, q)} title="Genvej: N">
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

function LiveQuestionCard() {
  const content = useContent((s) => s.content)
  const scene = useShow((s) => s.snapshot.live.scene)
  const cur = currentLiveQuestion()
  if (!cur) return null
  const { live: lq, q, r } = cur
  const steps = revealSteps(q)
  const isBoard = r.kind === 'board'
  const answered = lq.answer !== null
  // Når svaret er vist, fører den store knap videre: næste spørgsmål eller næste runde.
  const qs = questionsOf(content, r.id)
  const nextQ = answered && !isBoard ? qs[qs.findIndex((x) => x.id === q.id) + 1] : undefined
  const rounds = roundsSorted(content).filter((x) => x.enabled)
  const nextRound = answered && !isBoard && !nextQ ? rounds[rounds.findIndex((x) => x.id === r.id) + 1] : undefined
  const snippets = snippetsOf(q)
  const nextSnippet = snippets[lq.step + 1]
  const nextLabel =
    answered ? (isBoard ? 'Tilbage til pladen' : 'Sidste spørgsmål er slut') : lq.step < steps ? (nextSnippet ? `Spil ${snippetLabel(nextSnippet).toLowerCase()}` : q.clues.length ? `Vis ledetråd ${lq.step + 1}` : 'Zoom ud') : 'Afslør svar'

  return (
    <div className="rounded-xl border border-red-500/60 bg-red-500/10 p-3">
      <div className="mb-1 flex items-center justify-between text-xs font-semibold tracking-widest text-white/50 uppercase">
        <span>
          På skærmen · {isBoard ? lq.category || 'felt' : `spørgsmål ${lq.number}/${lq.total}`}
          {steps > 0 && ` · trin ${lq.step}/${steps}`}
        </span>
      </div>
      <ShowAgain />
      <QuestionDetails round={r} q={q} step={lq.step} points={lq.points} />
      {isBoard && (
        <div className="mt-3">
          <TurnPicker label="Hvem svarer?" active={lq.turn ?? null} onPick={(id) => setTurn(r, id)} />
        </div>
      )}
      {snippets.length > 0 && !answered && (
        <div className="mt-3">
          <div className="mb-1 text-xs font-semibold tracking-widest text-white/50 uppercase">Spil i loop</div>
          <div className="grid grid-cols-4 gap-2">
            {snippets.map((s, i) => (
              <button key={i} className={`btn tone c-cyan min-h-14 min-w-0 flex-col gap-0 px-1 text-sm ${i === lq.snippet ? 'is-on' : ''}`} aria-pressed={i === lq.snippet} onClick={() => goToStep(i)}>
                {snippetLabel(s)}
                <span className="text-xs opacity-80">{s.points} point</span>
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button className="btn tone c-slate" onClick={prevStep} disabled={lq.step === 0 && !answered} title="Genvej: ←">
          {answered ? <EyeOff size={18} /> : <ChevronLeft size={22} />} {answered ? 'Skjul svar' : 'Tilbage'}
        </button>
        {nextQ ? (
          <button className="btn tone c-pink solid col-span-2 min-h-16 text-lg" onClick={() => showQuestion(r, nextQ)}>
            <Send size={20} /> Næste spørgsmål
          </button>
        ) : nextRound ? (
          <button
            className="btn tone c-purple solid col-span-2 min-h-16 text-lg"
            onClick={() => goToStop(routeNow().findIndex((s) => s.round?.id === r.id) + 1)}
          >
            <Clapperboard size={20} /> Videre: {routeNow()[routeNow().findIndex((s) => s.round?.id === r.id) + 1]?.title}
          </button>
        ) : (
          <button
            className={`btn tone ${lq.step >= steps ? 'c-green' : 'c-cyan'} solid col-span-2 min-h-16 text-lg`}
            onClick={nextStep}
            disabled={answered && !isBoard}
            title="Genvej: mellemrum / →"
          >
            {nextLabel} <ChevronRight size={22} />
          </button>
        )}
      </div>
      {!answered && (
        <div className="mt-2 flex gap-2">
          <button className="btn tone c-red flex-1" onClick={markWrong} disabled={scene !== 'content'} title="Genvej: F">
            <X size={18} /> Forkert svar
          </button>
          {lq.step < steps && (
            <button className="btn tone c-green flex-1" onClick={revealAnswer} title="Genvej: A">
              <Eye size={18} /> Afslør svar nu
            </button>
          )}
        </div>
      )}
      {q.media && q.media.kind !== 'image' && (
        <div className="mt-2 grid grid-cols-3 gap-2">
          {lq.mediaPlaying ? (
            <button className="btn tone c-orange solid" onClick={() => mediaControl('pause')} title="Genvej: M">
              <Pause size={18} /> Pause
            </button>
          ) : (
            <button className="btn tone c-green solid" onClick={() => mediaControl('play')} title="Genvej: M">
              <Play size={18} /> Afspil
            </button>
          )}
          <button className="btn tone c-slate col-span-2" onClick={() => mediaControl('restart')}>
            <RotateCcw size={18} /> Forfra
          </button>
        </div>
      )}
      <QuickPoints />
    </div>
  )
}

/** Spørgsmål og svar til hosten. `step` viser, hvilke ledetråde der er fremme på skærmen. */
function QuestionDetails({ round, q, step, points, compact }: { round: Round; q: Question; step?: number; points?: number; compact?: boolean }) {
  return (
    <div className="flex flex-col gap-2">
      {q.prompt && <p className={compact ? 'font-semibold' : 'text-xl leading-snug font-bold'}>{q.prompt}</p>}
      {q.media && <p className="text-sm text-white/60">{mediaLabel(q)}</p>}
      {q.clues.length > 0 && (
        <ol className="list-inside list-decimal text-sm">
          {q.clues.map((c, i) => (
            <li key={i} className={step === undefined ? 'text-white/70' : i < step ? 'font-semibold text-white' : 'text-white/40'}>
              {c}
            </li>
          ))}
        </ol>
      )}
      <div className="flex items-baseline gap-3 rounded-lg bg-green-500/15 px-3 py-2">
        <span className="text-xs font-bold tracking-widest text-green-300 uppercase">Svar</span>
        <span className={`min-w-0 flex-1 font-extrabold text-green-200 ${compact ? '' : 'text-xl'}`}>{q.answer || '—'}</span>
        <span className="shrink-0 text-sm text-white/50">{points ?? (snippetsOf(q).length ? snippetsOf(q).map((s) => s.points).join('/') : pointsFor(q, round))} point</span>
      </div>
      {q.notes && (
        <div className="rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-100">
          <span className="font-bold">Note: </span>
          {q.notes}
        </div>
      )}
    </div>
  )
}

function mediaLabel(q: Question): string {
  if (!q.media) return ''
  const label = { image: '🖼 Billede', video: '🎬 Video', audio: '🎵 Lyd', youtube: '▶ YouTube' }[q.media.kind]
  if (snippetsOf(q).length) return `${label} i udsnit: ${snippetsOf(q).map(snippetLabel).join(' · ')}`
  return q.zoom ? `${label} (zoom ud)` : label
}
