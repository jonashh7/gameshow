import { Check, ChevronLeft, ChevronRight, Clapperboard, Eye, EyeOff, LayoutGrid, Pause, Play, RotateCcw, Send, Timer } from 'lucide-react'
import { useEffect, type CSSProperties } from 'react'
import { Link } from 'react-router'
import { boardQuestions, boardTurn, configUsed, nextTeam, pointsFor, revealSteps, ROUND_KIND_LABEL, roundTimerMs, usedTiles, type Question, type Round } from '../../core/content'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { useShow } from '../../core/store'
import { formatTimer, useTimerLeft } from '../../core/useTimerLeft'
import {
  adjustTimer,
  currentLiveQuestion,
  hideAnswer,
  mediaControl,
  nextStep,
  prevStep,
  revealAnswer,
  setTurn,
  showBoard,
  showQuestion,
  showRoundIntro,
  showTimer,
  teamOrder,
  toggleTimer,
  toggleUsed,
} from './liveContent'
import { usePrepared } from './prepared'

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

  // Vælg første runde automatisk.
  useEffect(() => {
    if (!roundId && rounds[0]) select(rounds[0].id, null)
  }, [roundId, rounds, select])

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
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">Runder</h2>
        <Link to={`/host/${showId}/indhold`} className="text-sm text-white/60 underline">
          Redigér indhold
        </Link>
      </div>

      <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
        {rounds.map((r, i) => (
          <button
            key={r.id}
            className={`btn tone c-cyan shrink-0 ${r.id === round?.id ? 'is-on' : ''}`}
            onClick={() => select(r.id, null)}
          >
            {i + 1}. {r.title || 'Uden navn'}
            {live.content?.roundId === r.id && <span className="ml-2 size-2 rounded-full bg-red-500" />}
          </button>
        ))}
      </div>

      {round && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <button className="btn tone c-purple" disabled={!live.isLive} onClick={() => showRoundIntro(round)}>
              <Clapperboard size={18} /> Vis rundeintro
            </button>
            <span className="text-sm text-white/50">
              {ROUND_KIND_LABEL[round.kind]} · {round.defaultPoints} point
              {!round.powerupsAllowed && ' · ingen power-ups'}
            </span>
          </div>

          {liveQ && <LiveQuestionCard />}

          {round.kind === 'sequence' ? (
            <>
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
              {prepared && <PreparedCard round={round} q={prepared} index={questions.indexOf(prepared)} />}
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
      {live.scene !== 'content' && <span className="text-xs font-semibold text-yellow-300">Skjult: tryk "Vis runde"</span>}
      <div role="timer" className={`text-center text-7xl font-black tabular-nums ${left <= 10_000 ? 'text-red-400' : ''}`}>
        {formatTimer(left)}
      </div>
      <button className={`btn tone solid min-h-16 text-xl ${running ? 'c-orange' : 'c-green'}`} disabled={!live.isLive} onClick={toggleTimer} title="Genvej: mellemrum">
        {running ? <Pause size={24} /> : <Play size={24} />} {label}
      </button>
      <div className="grid grid-cols-3 gap-2">
        <button className="btn tone c-slate" onClick={() => adjustTimer(-10_000)}>
          −10 sek.
        </button>
        <button className="btn tone c-slate" onClick={() => adjustTimer(10_000)}>
          +10 sek.
        </button>
        <button className="btn tone c-slate" onClick={() => showTimer(round)}>
          <RotateCcw size={18} /> Nulstil
        </button>
      </div>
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
      <div className="grid grid-cols-2 gap-2">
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

function PreparedCard({ round, q, index }: { round: Round; q: Question; index: number }) {
  const isLive = useShow((s) => s.snapshot.live.isLive)
  const liveQId = useShow((s) => (s.snapshot.live.content?.kind === 'question' ? s.snapshot.live.content.questionId : null))
  return (
    <div className="rounded-xl border border-neon-purple/50 bg-neon-purple/10 p-3">
      <div className="mb-1 text-xs font-semibold tracking-widest text-white/50 uppercase">Forberedt · {round.kind === 'board' ? q.category || `felt ${index + 1}` : `spørgsmål ${index + 1}`}</div>
      <QuestionDetails round={round} q={q} />
      <button
        className="btn tone c-pink solid mt-3 w-full text-lg"
        disabled={!isLive || liveQId === q.id}
        onClick={() => showQuestion(round, q)}
        title="Genvej: N"
      >
        <Send size={20} />
        {liveQId === q.id ? 'Er på skærmen' : 'Send spørgsmål til skærm'}
      </button>
    </div>
  )
}

function LiveQuestionCard() {
  const live = useShow((s) => s.snapshot.live)
  useContent((s) => s.content) // gen-render når indhold indlæses
  const cur = currentLiveQuestion()
  if (!cur) return null
  const { live: lq, q, r } = cur
  const steps = revealSteps(q)
  const onScreen = live.isLive && live.scene === 'content'
  const isBoard = r.kind === 'board'
  const nextLabel =
    lq.answer !== null ? (isBoard ? 'Tilbage til pladen' : 'Svar er afsløret') : lq.step < steps ? (q.clues.length ? `Vis ledetråd ${lq.step + 1}` : 'Zoom ud') : 'Afslør svar'

  return (
    <div className="rounded-xl border border-red-500/60 bg-red-500/10 p-3">
      <div className="mb-1 flex items-center justify-between text-xs font-semibold tracking-widest text-white/50 uppercase">
        <span>
          På skærmen · {isBoard ? lq.category || 'felt' : `spørgsmål ${lq.number}/${lq.total}`}
          {steps > 0 && ` · trin ${lq.step}/${steps}`}
        </span>
        {!onScreen && <span className="text-yellow-300 normal-case">(skjult: tryk "Vis runde")</span>}
      </div>
      <QuestionDetails round={r} q={q} />
      {isBoard && (
        <div className="mt-3">
          <TurnPicker label="Hvem svarer?" active={lq.turn ?? null} onPick={(id) => setTurn(r, id)} />
        </div>
      )}
      <div className="mt-3 grid grid-cols-3 gap-2">
        <button className="btn tone c-slate" onClick={prevStep} disabled={lq.step === 0 && lq.answer === null} title="Genvej: ←">
          <ChevronLeft size={22} /> Tilbage
        </button>
        <button
          className={`btn tone ${lq.step >= steps ? 'c-green' : 'c-cyan'} solid col-span-2 text-lg`}
          onClick={nextStep}
          disabled={lq.answer !== null && !isBoard}
          title="Genvej: mellemrum / →"
        >
          {nextLabel} <ChevronRight size={22} />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {lq.answer === null ? (
          <button className="btn tone c-green col-span-2" onClick={revealAnswer} title="Genvej: A">
            <Eye size={18} /> Afslør svar nu
          </button>
        ) : (
          <button className="btn tone c-slate col-span-2" onClick={hideAnswer}>
            <EyeOff size={18} /> Skjul svar igen
          </button>
        )}
      </div>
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
    </div>
  )
}

function QuestionDetails({ round, q }: { round: Round; q: Question }) {
  return (
    <div className="flex flex-col gap-2">
      {q.prompt && <p className="text-lg font-semibold">{q.prompt}</p>}
      {q.media && <p className="text-sm text-white/60">{mediaLabel(q)}</p>}
      {q.clues.length > 0 && (
        <ol className="list-inside list-decimal text-sm text-white/70">
          {q.clues.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ol>
      )}
      <div className="rounded-lg bg-green-500/15 px-3 py-2">
        <span className="text-xs font-bold tracking-widest text-green-300 uppercase">Svar</span>
        <div className="text-xl font-extrabold text-green-200">{q.answer || '—'}</div>
      </div>
      {q.notes && (
        <div className="rounded-lg bg-yellow-500/10 px-3 py-2 text-sm text-yellow-100">
          <span className="font-bold">Note: </span>
          {q.notes}
        </div>
      )}
      <div className="text-sm text-white/50">{pointsFor(q, round)} point</div>
    </div>
  )
}

function mediaLabel(q: Question): string {
  if (!q.media) return ''
  const label = { image: '🖼 Billede', video: '🎬 Video', audio: '🎵 Lyd', youtube: '▶ YouTube' }[q.media.kind]
  return q.zoom ? `${label} (zoom ud)` : label
}
