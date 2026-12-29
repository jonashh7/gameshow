import { Clapperboard, Crown, Dices, FerrisWheel, Hourglass, MonitorOff, Music, Pause, Play, Route, SkipForward, Sparkles, Square, Swords, Trophy, VolumeX, type LucideIcon } from 'lucide-react'
import { useShow } from '../../core/store'
import type { Scene } from '../../core/types'
import { useState } from 'react'
import { WHEEL_NAME } from '../../core/wheel'
import { useContent } from '../../core/contentStore'
import { ConfirmDialog } from './ConfirmDialog'
import { findTiebreak, introPatch, nextStop, routeNow, showMap, showTiebreak, toggleOverlay } from './liveContent'
import { openWheel } from './wheelActions'
import { WinnerDialog } from './WinnerDialog'

const SCENE_LABEL: Record<Scene, string> = {
  waiting: 'Venteskærm',
  scoreboard: 'Pointtavle',
  pause: 'Pauseskærm',
  black: 'Sort skærm',
  content: 'Runde',
  intro: 'Intro',
  wheel: 'Hjul',
  winner: 'Vinderfejring',
  var: 'VAR-tjek',
  'var-medhold': 'VAR: medhold',
  'var-afvist': 'VAR: afvist',
}

/** Reserven: knapperne, der skifter billede uden om planen. */
export function ScreenPanel() {
  const live = useShow((s) => s.snapshot.live)
  const dispatch = useShow((s) => s.dispatch)
  const onAir: Scene = live.isLive ? live.scene : 'waiting'

  const show = (scene: Scene) => dispatch({ type: 'live.set', patch: { scene, resumeScene: null } })
  const playIntro = () => dispatch({ type: 'live.set', patch: introPatch() })
  const [ending, setEnding] = useState(false)
  const hasTiebreak = useContent((s) => findTiebreak(s.content) !== null)

  const off = !live.isLive
  const onMap = onAir === 'content' && live.content?.kind === 'map'

  return (
    <section className={`card flex flex-col gap-3 p-3 ${live.isLive ? 'border-red-500/50' : ''}`}>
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
          <button className="btn tone c-slate min-h-9 px-3 text-xs" onClick={() => setEnding(true)}>
            <Square size={14} /> Afslut live
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-1.5 sm:grid-cols-6">
        <SceneButton icon={Clapperboard} label="Runde" color="c-cyan" on={onAir === 'content'} disabled={off || !live.content} onClick={() => show('content')} hint="R" />
        <SceneButton icon={Trophy} label="Stilling" color="c-yellow" on={onAir === 'scoreboard'} disabled={off} onClick={() => show('scoreboard')} hint="S" />
        {onAir === 'pause' ? (
          <SceneButton icon={Play} label="Fortsæt" color="c-green" on onClick={() => toggleOverlay('pause')} hint="P" />
        ) : (
          <SceneButton icon={Pause} label="Pause" color="c-orange" on={false} disabled={off} onClick={() => toggleOverlay('pause')} hint="P" />
        )}
        {onAir === 'black' ? (
          <SceneButton icon={Play} label="Vis igen" color="c-green" on onClick={() => toggleOverlay('black')} hint="B" />
        ) : (
          <SceneButton icon={MonitorOff} label="Sort" color="c-red" on={false} disabled={off} onClick={() => toggleOverlay('black')} hint="B" />
        )}
        <SceneButton icon={Sparkles} label="Intro" color="c-purple" on={onAir === 'intro'} disabled={off} onClick={playIntro} hint="I" />
        <SceneButton icon={Hourglass} label="Vent" color="c-slate" on={live.isLive && onAir === 'waiting'} disabled={off} onClick={() => show('waiting')} />
      </div>

      <SkipRoundButton />

      <MusicControl />

      {!off && (
        <div className="grid grid-cols-2 gap-1.5">
          <ExtraButton icon={Route} label="Spilleplade" color="c-green" on={onMap} onClick={showMap} />
          <ExtraButton icon={Dices} label="Taberhjul" color="c-yellow" on={onAir === 'wheel' && live.wheel.mode === 'lucky'} disabled={onAir === 'wheel'} onClick={() => openWheel('lucky')} hint="J" />
          <ExtraButton icon={FerrisWheel} label="Lykkehjul" color="c-pink" on={onAir === 'wheel' && live.wheel.mode !== 'lucky'} disabled={onAir === 'wheel'} onClick={() => openWheel('chance')} hint="H" />
          <WinnerButton />
          {hasTiebreak && <ExtraButton icon={Swords} label="Omkamp" color="c-red" on={onAir === 'content' && live.content?.kind === 'question' && !!live.content.tiebreak} onClick={showTiebreak} />}
        </div>
      )}

      {ending && (
        <ConfirmDialog
          title="Afslut live?"
          confirmLabel="Ja, afslut"
          onCancel={() => setEnding(false)}
          onConfirm={() => {
            dispatch({ type: 'live.set', patch: { isLive: false } })
            setEnding(false)
          }}
        >
          <p>Skærmen går tilbage til venteskærmen. Point og hold bliver gemt.</p>
        </ConfirmDialog>
      )}
    </section>
  )
}

/** Spring resten af runden over. Den store Næste-knap øverst tager alle skridt med. */
function SkipRoundButton() {
  const live = useShow((s) => s.snapshot.live)
  useContent((s) => s.content) // tegnes igen, når runderne ændres
  const next = routeNow()[live.progress + 1]
  if (!live.isLive || !next || next.art === 'winner') return null
  return (
    <button className="btn tone c-slate min-h-9 text-xs" onClick={nextStop}>
      <SkipForward size={16} className="shrink-0" /> <span className="truncate">Spring til: {next.round?.title || next.title}</span>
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
