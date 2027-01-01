import { Check, Pause, Play, QrCode, RotateCcw, Swords, Trophy, Wine, X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router'
import {
  BOARD_SIZE, boardCols, isAnswerImage, isSoundOnly, boardQuestions, boardTurn, passOn, configUsed, guessHint, hasNews, hasPhoneAnswer, isClosest, isReadAloud, isTiebreak, nextTeam, introPenalty, qrOn, needsBoth, snippetLabel, snippetsOf, snippetWorth, turnsPerTeam, usedTiles, type LiveQuestion as LiveQ, type LiveTimer, type Question, type Round, type StartReason,
} from '../../core/content'
import { beltHolder } from '../../core/belt'
import { NEWS } from '../../core/music'
import { questionsOf, roundsSorted, useContent } from '../../core/contentStore'
import { standings } from '../../core/scores'
import { useShow } from '../../core/store'
import { isVar, verdictOf, type Verdict } from '../../core/varCheck'
import { useIntroOver } from '../../core/useIntroOver'
import { formatTimer, useTimerLeft } from '../../core/useTimerLeft'
import { accuse, crownTask, currentLiveQuestion, findTiebreak, decideVar, goToStep, markWrong, mediaControl, popCorks, roundNumber, routeNow, setQr, setTurn, showTiebreak, showTimer, teamOrder, toggleHardCard, toggleTimer } from './liveContent'
import { SaveResult } from '../results/SaveResult'
import { usePrepared } from './prepared'
import { PerksPicker } from './PerksPicker'
import { Note, QuestionDetails } from './QuestionDetails'
import { TILES_ID } from './runNext'
import { WHEEL_FIELDS } from '../../core/wheel'
import { TurnPicker } from './TurnPicker'
import { WheelPanel } from './WheelPanel'

/**
 * Midten af kontrolpanelet: det, der sker lige nu, og kun de knapper, der hører til det.
 * Næste-knappen øverst fører videre. Alt andet ligger under "Hvis noget går galt".
 */
export function StagePanel({ showId }: { showId: string }) {
  const live = useShow((s) => s.snapshot.live)
  const content = useContent((s) => s.content)
  const loading = useContent((s) => s.loading)
  const round = content.rounds.find((r) => r.id === live.content?.roundId)
  useBoardMemory(round)

  return (
    <>
      <WheelPanel />
      {!(live.isLive && live.scene === 'wheel') &&
        (roundsSorted(content).some((r) => r.enabled) ? (
          <Now round={round} />
        ) : (
          <Stage title="Runder">
            <p className="text-white/60">{loading ? 'Henter indhold…' : 'Der er ingen runder endnu.'}</p>
            <Link to={`/host/${showId}/indhold`} className="btn btn-pink">
              Opret runder og spørgsmål
            </Link>
          </Stage>
        ))}
    </>
  )
}

function Stage({ title, note, children }: { title: string; note?: string; children?: ReactNode }) {
  return (
    <section className="card flex flex-col gap-2 px-2.5 py-2 sm:gap-3 sm:p-4" data-stage>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 className="min-w-0 leading-tight font-black sm:text-2xl">{title}</h2>
        {note && <span className="text-sm font-semibold text-white/60">{note}</span>}
      </div>
      {children}
    </section>
  )
}

const Text = ({ children }: { children: ReactNode }) => <p className="text-sm text-white/70 sm:text-base">{children}</p>

function CorksButton() {
  const enough = useShow((s) => s.snapshot.teams.length > 1)
  return enough ? (
    <button className="btn tone c-pink" onClick={popCorks}>
      <Wine size={18} className="shrink-0" /> Ryst flaskerne igen
    </button>
  ) : null
}

function Now({ round }: { round?: Round }) {
  const live = useShow((s) => s.snapshot.live)
  const c = live.content
  const phoneQuestion = useContent((s) => (round ? questionsOf(s.content, round.id).find(hasPhoneAnswer) : undefined))
  const lastAnswer = useContent((s) => (c?.kind === 'break' ? s.content.questions.find((q) => q.id === c.after?.questionId)?.answer : undefined))
  const penalty = useContent((s) => (round ? introPenalty(round, questionsOf(s.content, round.id), c?.kind === 'round-intro' && c.rules) : ''))
  const introOver = useIntroOver(live.scene === 'intro' ? live.introStartedAt : null)
  if (!live.isLive)
    return (
      <Stage title="Klar til showet">
        <Text>Åbn skærmen, og tjek, at holdene er med. Tryk så på Gå live.</Text>
      </Stage>
    )
  if (live.scene === 'pause') return <Stage title="Pause"><Text>Pauseskærmen er fremme.</Text></Stage>
  if (live.scene === 'black') return <Stage title="Skærmen er sort" />
  if (isVar(live.scene)) return <VarPanel verdict={verdictOf(live.scene)} />
  if (live.scene === 'intro' && introOver) return <Rules />
  if (live.scene === 'intro') return <Stage title="Introen"><Text>Når sangen er slut, kommer spillepladen frem, så du kan forklare reglerne.</Text></Stage>
  if (live.scene === 'winner') return <Stage title="Vinderen kåres 🏆"><SaveResult /></Stage>
  if (live.scene === 'waiting') return <Stage title="Venteskærmen er fremme" />
  if (live.scene === 'scoreboard') return <Stage title="Stillingen er fremme"><Text>Fortæl, hvem der fører. Mangler et hold point, kan du give dem nu.</Text><CorksButton /><TiebreakButton /></Stage>

  const title = round ? (isTiebreak(round) ? round.title : `${roundNumber(round.id)}. ${round.title}`) : ''
  switch (round && c?.kind) {
    case 'guess':
      return (
        <Stage title={title} note="Gæt emnet · 1 point">
          <p className="text-xl font-bold">”{guessHint(round!)}”</p>
          <Text>Lad holdene gætte, hvad runden handler om. Introen afslører det.</Text>
          <QrToggle round={round!} />
        </Stage>
      )
    case 'round-intro':
      if (c?.kind === 'round-intro' && c.rules)
        return (
          <Stage title={title} note="Reglerne">
            <Text>Rundens skærm er fremme igen. Forklar reglerne, og tryk så på Første spørgsmål.</Text>
            {penalty && <Penalty cost={penalty} />}
            {phoneQuestion && <QrToggle round={round!} q={phoneQuestion} />}
          </Stage>
        )
      return (
        <Stage title={title} note="Rundeintro">
          {round!.subtitle && <Text>{round!.subtitle}</Text>}
          {penalty && <Penalty cost={penalty} />}
          {hasNews(round!) && (
            <>
              <Text>Breaking news bryder ind af sig selv.{!NEWS.voice && ' Oplæserens stemme mangler endnu, så læs den selv højt:'}</Text>
              {!NEWS.voice && <p className="text-lg font-bold">”{NEWS.lines.map((l) => l.text).join(' ')}”</p>}
            </>
          )}
          {phoneQuestion && <QrToggle round={round!} q={phoneQuestion} />}
        </Stage>
      )
    case 'question':
      return <LiveQuestion title={title} />
    case 'break':
      return (
        <Stage title={title} note="Rolig pause">
          {lastAnswer && (
            <p className="text-lg leading-snug font-bold sm:text-xl">
              Rigtigt svar: <span className="text-green-300">{lastAnswer}</span>
            </p>
          )}
          <Text>Tal svaret færdigt, og giv point. Næste spørgsmål kommer først, når du trykker Næste.</Text>
        </Stage>
      )
    case 'wheel-intro':
      return <Stage title={title} note="Lykkehjulet"><Text>Introen spiller. Hjulet åbner af sig selv, når sangen er slut.</Text></Stage>
    case 'board':
      return <Tiles title={title} round={round!} />
    case 'timer':
      return <Clock title={title} round={round!} t={c as LiveTimer} />
  }
  const stop = routeNow()[live.progress]
  if (!stop) return <Rules />
  return (
    <Stage title="Spillepladen">
      <Text>Holdene står ved {stop.round?.title || stop.title}.</Text>
    </Stage>
  )
}

/** VAR-tjekket kører, til hosten afgør det. */
function VarPanel({ verdict }: { verdict: Verdict | null }) {
  const suspect = useShow((s) => s.snapshot.live.suspect)
  return (
    <Stage title="VAR-tjek" note={verdict ? 'Afgjort' : 'Dommeren kigger'}>
      <div className="grid grid-cols-2 gap-2">
        <button className={`btn tone c-green min-h-20 min-w-0 px-2 text-xl font-black ${verdict !== 'afvist' ? 'solid' : ''}`} aria-pressed={verdict === 'medhold'} onClick={() => decideVar('medhold')}>
          <Check size={24} className="shrink-0" /> Medhold
        </button>
        <button className={`btn tone c-red min-h-20 min-w-0 px-2 text-xl font-black ${verdict !== 'medhold' ? 'solid' : ''}`} aria-pressed={verdict === 'afvist'} onClick={() => decideVar('afvist')}>
          <X size={24} className="shrink-0" /> Afvist
        </button>
      </div>
      <TurnPicker label="Hvem brokker sig? Kommer på forbryderfoto" active={suspect} onPick={accuse} />
      <Text>{verdict ? 'Skal det ændre stillingen, så ret pointene nedenfor.' : 'Træk den, så længe det er sjovt. Showet står stille imens.'}</Text>
    </Stage>
  )
}

/** Spillepladen før første runde: reglerne forklares, og hosten kan give startfordele. */
const Rules = () => (
  <Stage title="Spillepladen">
    <Text>Forklar reglerne. Har et hold fortjent en fordel, så tryk på den. Tryk igen for at tage den tilbage.</Text>
    <PerksPicker />
  </Stage>
)

/** Spørgsmålet på skærmen, svaret og de knapper, netop det spørgsmål har brug for. */
function LiveQuestion({ title }: { title: string }) {
  const cur = currentLiveQuestion()
  if (!cur) return <Stage title={title}><Text>Henter spørgsmålet…</Text></Stage>
  const { live: lq, q, r } = cur
  const isBoard = r.kind === 'board'
  const answered = lq.answer !== null
  const playable = q.media !== null && q.media.kind !== 'image'
  return (
    <Stage title={title} note={isBoard ? lq.category || 'Felt' : lq.task ? 'Opgave' : lq.tiebreak ? 'Ekstra spørgsmål ved uafgjort' : lq.beltFrom !== undefined ? `Kamp ${lq.number} af ${lq.total}` : `Spørgsmål ${lq.number} af ${lq.total}`}>
      {isReadAloud(r) && !answered && <p className="-mb-1 text-sm font-bold text-cyan-200">📣 Læs op. Teksten står ikke på skærmen{isAnswerImage(q, r) && ', og billedet kommer med svaret'}.</p>}
      <QuestionDetails round={r} q={q} step={lq.step} points={lq.points} note={false} />
      {playable && <MediaButtons q={q} playing={lq.mediaPlaying} played={lq.mediaPlaying || lq.mediaNonce > 0} snippet={lq.snippet} answered={answered} noWrong={!!lq.penalty || isClosest(q)} />}
      {isClosest(q) && (
        <p className="rounded-lg border border-cyan-400/60 bg-cyan-500/15 px-2.5 py-1.5 text-sm leading-snug font-bold text-cyan-100 sm:text-base">
          ✍️ Begge hold skriver et bud. Det nærmeste får {lq.points} point, og er de lige tæt på, får begge. Ingen får minus.
        </p>
      )}
      {lq.beltFrom !== undefined && <BeltNote lq={lq} />}
      {lq.penalty && !answered && <Penalty cost={`${lq.penalty}`} tap />}
      {lq.task && <TurnPicker label="Hvem er på?" active={lq.turn ?? null} onPick={(id) => setTurn(r, id)} />}
      {isBoard && <Chance r={r} lq={lq} />}
      {lq.task && <TaskWinner turn={lq.turn ?? null} winner={lq.winner} />}
      {!answered && !lq.task && (
        <div className="flex gap-2 empty:hidden">
          {!isBoard && !playable && !lq.penalty && !isClosest(q) && <WrongButton />}
          {hasPhoneAnswer(q) && <QrToggle round={r} q={q} short />}
        </div>
      )}
      <Note q={q} answered={answered} />
      <TiebreakButton />
    </Stage>
  )
}

/** Hvem har bæltet, og hvad er næste ledetråd? */
function BeltNote({ lq }: { lq: LiveQ }) {
  const { teams, events } = useShow((s) => s.snapshot)
  const holder = teams.find((t) => t.id === beltHolder(events, lq.beltFrom ?? 0))?.name
  return <Text>{lq.beltWon ? 'Bæltet er vundet. Det ekstra point er givet.' : holder ? <>Bæltet: <b className="text-white">{holder}</b></> : 'Ingen har bæltet endnu. Den første, der får point, tager det.'}</Text>
}

/** Lige før kåringen kan hosten selv trykke omkampen frem. Står holdene lige, lyser knappen op. */
function TiebreakButton() {
  const { live, teams, events } = useShow((s) => s.snapshot)
  const ready = useContent((s) => findTiebreak(s.content) !== null)
  const c = live.content
  const over = routeNow()[live.progress + 1]?.art === 'winner' && c?.kind === 'question' && c.answer !== null && c.number === c.total && !c.tiebreak
  if (!ready || !over) return null
  const tied = standings(teams, events).filter((s) => s.rank === 1).length > 1
  return (
    <button className={`btn tone c-red min-h-12 ${tied ? 'solid font-black' : ''}`} onClick={showTiebreak}>
      <Swords size={20} className="shrink-0" /> {tied ? 'Det står lige: vis omkampen' : 'Vis omkampen'}
    </button>
  )
}

/** Fri kategori: hvem må svare nu? Et forkert svar giver chancen videre, og bagefter er det altid det andet hold, der vælger. */
function Chance({ r, lq }: { r: Round; lq: LiveQ }) {
  const teams = useShow((s) => s.snapshot.teams)
  const ids = teamOrder(teams)
  const name = (id?: string | null) => teams.find((t) => t.id === id)?.name
  if (lq.answer !== null) {
    const next = (lq.used?.length ?? 0) < Math.min(BOARD_SIZE, lq.total) && name(nextTeam(ids, lq.opener ?? null))
    return next ? <Text>Næste felt vælges af <b className="text-white">{next}</b>, uanset hvem der fik pointet.</Text> : null
  }
  const missed = lq.missed?.length ?? 0
  const after = lq.turn ? name(passOn(lq, ids).turn) : undefined
  return (
    <>
      <TurnPicker label={!lq.turn && missed ? 'Ingen ramte den. Vis svaret' : missed ? 'Chancen er gået videre til' : 'Svarer først'} active={lq.turn ?? null} onPick={(id) => setTurn(r, id)} />
      {lq.turn && (
        <button className="btn tone c-red min-h-12 min-w-0 px-2" onClick={markWrong} title="Genvej: F">
          <X size={18} className="shrink-0" /> <span className="min-w-0 truncate">Forkert{after ? `: nu må ${after}` : ' svar'}</span>
        </button>
      )}
    </>
  )
}

/** Slår QR-koden til svar på mobilen til og fra. Med `q` gælder det spørgsmål af samme slags: ja/nej eller skriftlige svar. */
function QrToggle({ round, q, short }: { round: Round; q?: Question; short?: boolean }) {
  const on = qrOn(round, q)
  return (
    <button className={`btn tone ${on ? 'c-cyan' : 'c-slate'}`} role="switch" aria-checked={on} onClick={() => setQr(round, !on, q)}>
      <QrCode size={18} className="shrink-0" /> {short ? `QR ${on ? 'til' : 'fra'}` : `Svar på mobilen: QR-koden er ${on ? 'slået til' : 'slået fra'}`}
    </button>
  )
}

/** Når det sidste hold har været på, kårer hosten vinderen. Trykket starter introen til Lykkehjulet. */
function TaskWinner({ turn, winner }: { turn: string | null; winner?: string }) {
  const teams = useShow((s) => s.snapshot.teams)
  const order = teamOrder(teams)
  if (!winner && (turn === null || turn !== order.at(-1))) return null
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-yellow-400/50 bg-yellow-400/10 p-2 sm:p-3">
      <span className={`font-bold ${winner ? '' : 'hidden sm:block'}`}>{winner ? 'Vinderen har fået hjulet. Tryk for at vise det igen:' : 'Hvem var bedst? Holdet vinder et spin på Lykkehjulet.'}</span>
      <div className="grid grid-cols-2 gap-2">
        {order.map((id) => (
          <button key={id} className="btn tone c-yellow solid min-h-14 min-w-0" onClick={() => crownTask(id)}>
            <Trophy size={20} className="shrink-0" /> <span className="truncate">{teams.find((t) => t.id === id)!.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** Huskeseddel om minuspoint. Med `tap` står der også, hvor hosten skal trykke. */
const Penalty = ({ cost, tap }: { cost: string; tap?: boolean }) => (
  <p className="rounded-lg border border-red-400/60 bg-red-500/20 px-2.5 py-1.5 text-sm leading-snug font-bold text-red-100 sm:text-base">
    ❌ Forkert svar koster {cost} point{tap && `: tryk −${cost}`}
  </p>
)

const WrongButton = () => (
  <button className="btn tone c-red min-h-11 min-w-0 flex-1 px-2 sm:min-h-12" onClick={markWrong} title="Genvej: F">
    <X size={18} className="shrink-0" /> <span>Forkert<span className="max-[420px]:hidden"> svar</span></span>
  </button>
)

/** Lyd og video: i musikrunden ét stykke af sangen ad gangen, ellers bare afspil og pause. */
function MediaButtons({ q, playing, played, snippet, answered, noWrong }: { q: Question; playing: boolean; played: boolean; snippet?: number; answered: boolean; /** Forkert svar gives ved holdet, når det koster point, og findes ikke, når det nærmeste bud vinder. */ noWrong: boolean }) {
  const snippets = answered ? [] : snippetsOf(q)
  const what = q.media && isSoundOnly(q.media) ? 'lyden' : 'videoen'
  return (
    <div className="flex flex-col gap-2">
      {snippets.length > 0 && (
        <div className="grid grid-cols-4 gap-2">
          {snippets.map((s, i) => (
            <button
              key={i}
              className={`btn tone c-blue min-h-14 min-w-0 flex-col gap-0 px-1 py-1 text-sm leading-tight font-extrabold sm:min-h-20 sm:text-base ${played ? (i === snippet ? 'is-on' : '') : i === 0 ? 'solid' : ''}`}
              aria-pressed={played && i === snippet}
              onClick={() => goToStep(i)}
            >
              <Play size={18} className="hidden sm:block" />
              {snippetLabel(s)}
              <span className="text-xs font-semibold opacity-80">{snippetWorth(s)} point</span>
            </button>
          ))}
        </div>
      )}
      {snippets.length > 0 && (
        <p className="text-center text-sm leading-tight font-bold text-sky-200">
          {needsBoth(snippets[snippet ?? 0]) ? 'Holdet skal kunne både kunstner og titel' : '1 point for kunstner og 1 for titel. Den ene er nok.'}
        </p>
      )}
      <div className="flex gap-2">
        {(played || snippets.length === 0) && (
          <button className={`btn tone ${playing ? 'c-orange' : 'c-blue'} solid min-h-12 min-w-0 flex-2 px-2 text-lg sm:min-h-14`} onClick={() => mediaControl(playing ? 'pause' : played ? 'play' : 'restart')} title="Genvej: M">
            {playing ? <Pause size={20} /> : <Play size={20} />} {playing ? 'Pause' : `Afspil ${what}`}
          </button>
        )}
        {played && (
          <button className="btn tone c-slate px-3 sm:min-h-14" onClick={() => mediaControl('restart')} title="Spil forfra" aria-label="Spil forfra">
            <RotateCcw size={18} />
          </button>
        )}
        {!answered && !noWrong && <WrongButton />}
      </div>
    </div>
  )
}

const STARTS: Record<StartReason, string> = {
  points: 'De begynder, fordi de har færrest point.',
  perks: 'Det står lige. De begynder, fordi de har færrest fordele.',
  draw: 'Alt står lige, så der er trukket lod.',
}

/** Kategoripladen: tryk på det felt, holdet vælger. Næste-knappen viser så spørgsmålet. */
function Tiles({ title, round }: { title: string; round: Round }) {
  const { live, teams } = useShow((s) => s.snapshot)
  const content = useContent((s) => s.content)
  const prepared = usePrepared()
  const chosenRef = useRef<HTMLDivElement>(null)
  const tiles = boardQuestions(questionsOf(content, round.id))
  const used = usedTiles(round, live.content)
  const chosen = prepared.roundId === round.id ? tiles.find((q) => q.id === prepared.questionId && !used.includes(q.id)) : undefined

  const chosenId = chosen?.id
  useEffect(() => {
    if (chosenId) chosenRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [chosenId])

  return (
    <Stage title={title} note={`${tiles.length - tiles.filter((q) => used.includes(q.id)).length} felter tilbage`}>
      {/* Når feltet er valgt, er det spørgsmålet, der er brug for plads til på en telefon. */}
      <div className={chosen ? 'max-sm:hidden' : ''}>
        <TurnPicker label="Hvem vælger felt?" active={boardTurn(round, live.content, teamOrder(teams))} onPick={(id) => setTurn(round, id)} />
        {used.length === 0 && live.content?.kind === 'board' && live.content.why && <p className="mt-1 text-sm text-white/70">{STARTS[live.content.why]}</p>}
      </div>
      <div id={TILES_ID} className={`grid gap-1.5 sm:gap-2 ${boardCols(tiles.length) === 3 ? 'grid-cols-3' : 'grid-cols-4'}`}>
        {tiles.map((q, i) => {
          const isUsed = used.includes(q.id)
          return (
            <button
              key={q.id}
              className={`btn tone min-h-14 min-w-0 px-0.5 py-1 text-xs leading-tight sm:min-h-16 sm:px-2 sm:text-sm ${isUsed ? 'c-slate' : 'c-purple'} ${q.id === chosenId ? 'is-on' : ''}`}
              disabled={isUsed}
              onClick={() => prepared.select(round.id, q.id)}
            >
              <span className={`max-w-full min-w-0 break-words ${isUsed ? 'line-through' : ''}`}>{q.category || `Felt ${i + 1}`}</span>
            </button>
          )
        })}
      </div>
      {chosen && (
        <div ref={chosenRef} className="scroll-mt-28 scroll-mb-60 rounded-xl border border-neon-purple/50 bg-neon-purple/10 p-2 sm:p-3">
          <QuestionDetails round={round} q={chosen} compact />
        </div>
      )}
    </Stage>
  )
}

/** Uret til fysiske runder: start, pause og hvis tur det er. */
function Clock({ title, round, t }: { title: string; round: Round; t: LiveTimer }) {
  const teams = useShow((s) => s.snapshot.teams)
  const left = useTimerLeft(t)
  const running = t.endsAt !== null && left > 0
  const fresh = t.endsAt === null && left >= t.totalMs
  const team = teams.find((x) => x.id === t.teamId)
  return (
    <Stage title={title} note={`Tur ${t.turn ?? 1} af ${Math.max(1, teams.length) * turnsPerTeam(round)}`}>
      {fresh ? (
        <div>
          <TurnPicker label="Hvis tur er det?" active={t.teamId ?? null} onPick={(id) => showTimer(round, undefined, id)} />
          {t.why && <p className="mt-1 text-sm text-white/70">{STARTS[t.why]}</p>}
        </div>
      ) : (
        team && (
          <p className="text-center text-lg font-extrabold" style={{ color: team.color }}>
            {team.name}
          </p>
        )
      )}
      <div role="timer" className={`text-center text-6xl leading-none font-black sm:text-7xl tabular-nums ${left <= 10_000 ? 'text-red-400' : ''}`}>
        {left === 0 ? 'Tiden er gået' : formatTimer(left)}
      </div>
      {t.extra && <p className="text-center text-sm font-semibold text-cyan-200">⏱️ Med Ekstra tid</p>}
      {left > 0 && (
        <button className={`btn tone solid min-h-16 text-xl ${running ? 'c-orange' : 'c-green'}`} onClick={toggleTimer} title="Genvej: T">
          {running ? <Pause size={24} /> : <Play size={24} />} {running ? 'Pause' : fresh ? 'Start uret' : 'Fortsæt'}
        </button>
      )}
      {team && !running && (
        <button className={`btn tone c-cyan min-h-11 min-w-0 px-2 ${t.hard === team.id ? 'is-on' : ''}`} aria-pressed={t.hard === team.id} onClick={toggleHardCard}>
          {WHEEL_FIELDS.free.icon} <span className="min-w-0 truncate">{t.hard === team.id ? 'Gratis gæt givet. Tryk for at fortryde' : 'Svært kort: giv Gratis gæt'}</span>
        </button>
      )}
    </Stage>
  )
}

/** Husker brugte felter og tur på pladen, også når en anden host-enhed har åbnet felter eller skiftet tur. */
function useBoardMemory(round: Round | undefined) {
  const { live, teams } = useShow((s) => s.snapshot)
  const mirrorRound = useContent((s) => s.mirrorRound)
  const board = round?.kind === 'board' ? round : undefined
  const ids = teamOrder(teams)
  const liveQ = live.content?.kind === 'question' ? live.content : null
  const usedKey = board ? usedTiles(board, live.content).join() : ''
  // Efter et åbent felt er det næste hold, der skal vælge.
  const turn = board ? (liveQ ? nextTeam(ids, liveQ.opener ?? null) : boardTurn(board, live.content, ids)) : null
  useEffect(() => {
    if (!board) return
    if (configUsed(board).join() !== usedKey || (board.config.turn ?? null) !== turn)
      mirrorRound({ ...board, config: { ...board.config, used: usedKey ? usedKey.split(',') : [], turn } })
  }, [board, usedKey, turn, mirrorRound])
}
