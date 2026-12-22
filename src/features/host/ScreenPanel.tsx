import { Clapperboard, Crown, Dices, FerrisWheel, Hourglass, MonitorOff, Music, Pause, Play, Radio, Route, Sparkles, Square, Trophy, VolumeX, type LucideIcon } from 'lucide-react'
import { useShow } from '../../core/store'
import type { Scene } from '../../core/types'
import { useState } from 'react'
import { standings } from '../../core/scores'
import { WHEEL_NAME } from '../../core/wheel'
import { ConfirmDialog } from './ConfirmDialog'
import { ScreenPreview } from './ScreenPreview'
import { useContent } from '../../core/contentStore'
import { goToStop, introPatch, nextStop, routeNow, showMap } from './liveContent'
import { openWheel } from './wheelActions'

const SCENE_LABEL: Record<Scene, string> = {
  waiting: 'Venteskærm',
  scoreboard: 'Pointtavle',
  pause: 'Pauseskærm',
  black: 'Sort skærm',
  content: 'Runde',
  intro: 'Intro',
  wheel: 'Lykkehjul',
  winner: 'Vinderfejring',
}

/** Hvad ser gæsterne lige nu? Lille preview og knapperne, der skifter billede. */
export function ScreenPanel({ showId }: { showId: string }) {
  const live = useShow((s) => s.snapshot.live)
  const dispatch = useShow((s) => s.dispatch)
  const onAir: Scene = live.isLive ? live.scene : 'waiting'

  const show = (scene: Scene) => dispatch({ type: 'live.set', patch: { scene, resumeScene: null } })
  const interrupt = (scene: 'pause' | 'black') =>
    dispatch({
      type: 'live.set',
      patch: {
        scene,
        resumeScene: live.scene === 'pause' || live.scene === 'black' ? live.resumeScene : live.scene,
      },
    })
  const goLive = () =>
    dispatch({ type: 'live.set', patch: { isLive: true, ...introPatch() } })
  const playIntro = () => dispatch({ type: 'live.set', patch: introPatch() })
  const resume = () => show(live.resumeScene ?? 'scoreboard')

  const off = !live.isLive
  const onMap = onAir === 'content' && live.content?.kind === 'map'

  return (
    <section className={`card flex flex-col gap-3 p-3 lg:col-start-2 lg:row-start-1 ${live.isLive ? 'border-red-500/50' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-extrabold">
          {live.isLive ? (
            <span className="rounded bg-red-600 px-2 py-0.5 text-xs font-black tracking-wider text-white">● LIVE</span>
          ) : (
            <span className="rounded bg-white/15 px-2 py-0.5 text-xs font-bold tracking-wider text-white/70">OFFLINE</span>
          )}
          {onAir === 'wheel' ? WHEEL_NAME[live.wheel.mode] : onMap ? 'Spilleplade' : SCENE_LABEL[onAir]}
        </div>
        {live.isLive && (
          <button className="btn tone c-slate min-h-9 px-3 text-xs" onClick={() => dispatch({ type: 'live.set', patch: { isLive: false } })}>
            <Square size={14} /> Afslut live
          </button>
        )}
      </div>

      <div className="grid grid-cols-[46%_minmax(0,1fr)] items-center gap-3 lg:grid-cols-1">
        <ScreenPreview showId={showId} />
        <div className="grid grid-cols-3 gap-1.5 lg:grid-cols-6">
          <SceneButton icon={Clapperboard} label="Runde" color="c-cyan" on={onAir === 'content'} disabled={off || !live.content} onClick={() => show('content')} hint="R" />
          <SceneButton icon={Trophy} label="Stilling" color="c-yellow" on={onAir === 'scoreboard'} disabled={off} onClick={() => show('scoreboard')} hint="S" />
          {onAir === 'pause' ? (
            <SceneButton icon={Play} label="Fortsæt" color="c-green" on onClick={resume} hint="P" />
          ) : (
            <SceneButton icon={Pause} label="Pause" color="c-orange" on={false} disabled={off} onClick={() => interrupt('pause')} hint="P" />
          )}
          {onAir === 'black' ? (
            <SceneButton icon={Play} label="Vis igen" color="c-green" on onClick={resume} hint="B" />
          ) : (
            <SceneButton icon={MonitorOff} label="Sort" color="c-red" on={false} disabled={off} onClick={() => interrupt('black')} hint="B" />
          )}
          <SceneButton icon={Sparkles} label="Intro" color="c-purple" on={onAir === 'intro'} disabled={off} onClick={playIntro} hint="I" />
          <SceneButton icon={Hourglass} label="Vent" color="c-slate" on={live.isLive && onAir === 'waiting'} disabled={off} onClick={() => show('waiting')} />
        </div>
      </div>

      <NextStopButton />

      <MusicControl />

      {off ? (
        <button className="btn tone c-red solid min-h-14 text-lg" onClick={goLive} title="Genvej: L">
          <Radio size={22} /> Gå live
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-1.5">
          <ExtraButton icon={Route} label="Spilleplade" color="c-green" on={onMap} onClick={showMap} />
          <ExtraButton icon={FerrisWheel} label="Lykkehjul" color="c-yellow" on={onAir === 'wheel' && live.wheel.mode === 'lucky'} disabled={onAir === 'wheel'} onClick={() => openWheel('lucky')} hint="H" />
          <ExtraButton icon={Dices} label="Chancehjul" color="c-pink" on={onAir === 'wheel' && live.wheel.mode === 'chance'} disabled={onAir === 'wheel'} onClick={() => openWheel('chance')} hint="C" />
          <WinnerButton />
        </div>
      )}
    </section>
  )
}

/** Showets røde tråd: ét tryk rykker holdene til næste felt og starter det. */
function NextStopButton() {
  const live = useShow((s) => s.snapshot.live)
  useContent((s) => s.content) // tegnes igen, når runderne ændres
  const next = routeNow()[live.progress + 1]
  if (!live.isLive || !next) return null
  if (next.art === 'winner') return <FinalStep index={live.progress + 1} />
  return (
    <button className="btn tone c-pink solid min-h-14 text-base" onClick={nextStop} title="Genvej: mellemrum på spillepladen">
      <Play size={20} /> Næste: {next.round?.title ?? next.title}
    </button>
  )
}

/** Baggrundsmusikken: til/fra og lydstyrke. */
function MusicControl() {
  const live = useShow((s) => s.snapshot.live)
  const dispatch = useShow((s) => s.dispatch)
  // Mens skyderen trækkes, vises den lokale værdi; der gemmes først, når man slipper.
  const [drag, setDrag] = useState<number | null>(null)
  const value = drag ?? live.musicVolume
  const save = () => {
    if (drag === null) return
    dispatch({ type: 'live.set', patch: { musicVolume: drag } })
    setDrag(null)
  }
  return (
    <div className="flex items-center gap-3">
      <button
        className={`btn tone ${live.musicOff ? 'c-slate' : 'c-blue'} min-h-9 px-3 text-xs`}
        onClick={() => dispatch({ type: 'live.set', patch: { musicOff: !live.musicOff } })}
      >
        {live.musicOff ? <VolumeX size={16} /> : <Music size={16} />} Musik {live.musicOff ? 'fra' : 'til'}
      </button>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={value}
        disabled={live.musicOff}
        aria-label="Lydstyrke på baggrundsmusik"
        className="min-w-0 flex-1 accent-sky-400 disabled:opacity-35"
        onChange={(e) => setDrag(Number(e.target.value))}
        onPointerUp={save}
        onKeyUp={save}
        onBlur={save}
      />
      <span className="w-9 text-right text-xs tabular-nums text-white/60">{value}</span>
    </div>
  )
}

/** Afslutningen: holdene rykker frem til pokalen, og vinderen kåres. */
function WinnerButton() {
  const { teams, live } = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const [open, setOpen] = useState(false)
  return (
    <>
      <ExtraButton icon={Crown} label="Kår vinder" color="c-orange" on={live.scene === 'winner'} disabled={teams.length === 0} onClick={() => setOpen(true)} />
      {open && (
        <WinnerDialog
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            dispatch({ type: 'live.set', patch: { scene: 'winner', winnerAt: Date.now(), resumeScene: null } })
            setOpen(false)
          }}
        />
      )}
    </>
  )
}

/** Sidste "Næste"-knap: pladen rykker til Vinderen, og derefter starter kåringen. */
function FinalStep({ index }: { index: number }) {
  const teams = useShow((s) => s.snapshot.teams)
  const [open, setOpen] = useState(false)
  return (
    <>
      <button className="btn tone c-orange solid min-h-14 text-base" disabled={teams.length === 0} onClick={() => setOpen(true)}>
        <Crown size={20} /> Næste: Kår vinderen
      </button>
      {open && (
        <WinnerDialog
          onCancel={() => setOpen(false)}
          onConfirm={() => {
            goToStop(index)
            setOpen(false)
          }}
        />
      )}
    </>
  )
}

/** Pop-uppen viser stillingen, så hosten kan tjekke point, før vinderen afsløres. */
function WinnerDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const { teams, events } = useShow((s) => s.snapshot)
  const rows = standings(teams, events)
  const winners = rows.filter((r) => r.rank === 1)
  return (
    <ConfirmDialog title="Klar til at kåre vinderen?" confirmLabel="Ja, kør!" onCancel={onCancel} onConfirm={onConfirm}>
      <ul className="flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.team.id} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {r.rank}. {r.team.name}
            </span>
            <b className="shrink-0">{r.score} point</b>
          </li>
        ))}
      </ul>
      <p className="text-sm text-white/60">
        {winners.length > 1 ? 'Det står lige. Skærmen viser uafgjort, så stil et ekstra spørgsmål først, hvis I vil have én vinder.' : 'Tjek, at alle point er givet. Vinderen bliver afsløret på skærmen.'}
      </p>
    </ConfirmDialog>
  )
}

type ButtonProps = {
  icon: LucideIcon
  label: string
  color: string
  on: boolean
  disabled?: boolean
  onClick: () => void
  hint?: string
}

function SceneButton(props: ButtonProps) {
  const Icon = props.icon
  return (
    <button
      className={`btn tone ${props.color} ${props.on ? 'is-on' : ''} min-h-12 min-w-0 flex-col gap-0.5 px-0.5 py-1.5 text-[11px]`}
      disabled={props.disabled}
      onClick={props.onClick}
      title={props.hint ? `Genvej: ${props.hint}` : undefined}
    >
      <Icon size={18} />
      {props.label}
    </button>
  )
}

function ExtraButton(props: ButtonProps) {
  const Icon = props.icon
  return (
    <button
      className={`btn tone ${props.color} ${props.on ? 'is-on' : ''} min-h-11 min-w-0 gap-1.5 px-1 text-xs whitespace-nowrap`}
      disabled={props.disabled}
      onClick={props.onClick}
      title={props.hint ? `Genvej: ${props.hint}` : undefined}
    >
      <Icon size={16} className="shrink-0" />
      {props.label}
    </button>
  )
}
