import { ArrowLeft, LifeBuoy, Music, Pause, Play, Trophy, Undo2, VolumeX, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { lastUndoable, scoresByTeam } from '../../core/scores'
import { stepBefore } from '../../core/stepBack'
import { isVar } from '../../core/varCheck'
import { WINNER_SECONDS } from '../../core/music'
import { useSongOver } from '../../core/useIntroOver'
import { useShow } from '../../core/store'
import { goBack, toggleOverlay, toggleVar } from './liveContent'
import { fmt, undoMutation } from './score'
import { scrollToStage } from './scrollToStage'
import { useStepHistory } from './stepHistory'
import { TeamsPanel } from './TeamsPanel'
import { useMedia } from './useMedia'
import { isTurning, openWheel } from './wheelActions'

/** Så mange point bagud, før Taberhjulet bliver tilbudt. */
const FAR_BEHIND = 3

/** Bliver stående nederst, når man ruller. På en telefon, der ligger ned, er der ikke plads til det. */
const STUCK =
  '[@media(min-height:500px)]:sticky bottom-0 z-30 -mx-2 bg-night px-2 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] shadow-[0_-10px_14px_var(--color-night)] sm:-mx-6 sm:px-6 has-[[data-editing]]:static'

/** Holdenes point og de få nødknapper, der altid skal være lige ved hånden under showet. */
export function ControlDock() {
  const { teams, live } = useShow((s) => s.snapshot)
  const wide = useMedia('(min-width: 640px)')
  if (!live.isLive) return <TeamsPanel />
  // Med mange hold ville pointene dække det hele. Så bliver kun nødknapperne stående.
  const together = teams.length <= (wide ? 4 : 2)
  return (
    <div className={together ? `${STUCK} flex flex-col gap-1.5 sm:gap-2` : 'contents'} data-dock>
      <TeamsPanel />
      <div className={together ? '' : STUCK}>
        <QuickBar />
      </div>
    </div>
  )
}

function QuickBar() {
  const { teams, events, live } = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const canStep = useStepHistory((s) => stepBefore(s.history) !== null)
  const c = live.content
  const canUnanswer = c?.kind === 'question' && (c.answer !== null || c.step > 0) // efter en genindlæsning uden hukommelse
  const interrupted = live.scene === 'pause' || live.scene === 'black'
  // Afslutningen og hjulet må ikke blive afbrudt af et tryk ved siden af.
  const ending = live.scene === 'winner'
  const winnerSongOver = useSongOver(ending ? live.winnerAt : null, WINNER_SECONDS)
  const celebrating = ending && !winnerSongOver
  const wheel = live.scene === 'wheel'
  const checking = isVar(live.scene)

  const undoable = lastUndoable(events)
  const undoTeam = undoable && teams.find((t) => t.id === undoable.teamId)

  const scores = scoresByTeam(teams, events)
  const totals = teams.map((t) => scores.get(t.id) ?? 0)
  const behind = !wheel && !ending && !checking && Math.max(...totals) - Math.min(...totals) >= FAR_BEHIND

  const back = () => {
    goBack()
    scrollToStage()
  }

  return (
    <div className="flex gap-1.5" role="toolbar" aria-label="Altid ved hånden">
      <Quick icon={ArrowLeft} label="Tilbage" color="c-slate" disabled={(!canStep && !canUnanswer) || ending || (wheel && isTurning(live.wheel))} onClick={back} title="Et skridt tilbage på skærmen. Genvej: ←" />
      <Quick
        icon={Undo2}
        label="Fortryd"
        color="c-orange"
        disabled={!undoable}
        onClick={() => {
          const m = undoMutation(events)
          if (m) dispatch(m)
        }}
        title="Fortryder de seneste point. Genvej: Ctrl+Z"
        aria-label={undoable && undoTeam ? `Fortryd ${fmt(undoable.delta)} til ${undoTeam.name}` : 'Fortryd point'}
      >
        {undoable && undoTeam && (
          <span className="rounded px-1 text-xs leading-tight font-black text-black" style={{ background: undoTeam.color }}>
            {fmt(undoable.delta)}
          </span>
        )}
      </Quick>
      <Quick icon={Trophy} label="Stilling" color="c-yellow" on={live.scene === 'scoreboard'} disabled={ending || wheel || checking || live.scene === 'intro'} onClick={() => toggleOverlay('scoreboard')} title="Genvej: S" />
      {behind && <Quick icon={LifeBuoy} label="Taberhjul" color="c-pink" onClick={() => openWheel('lucky')} title="Hjælp til holdet, der er langt bagud. Genvej: J" />}
      {interrupted ? (
        <Quick icon={Play} label="Fortsæt" color="c-green" on onClick={() => toggleOverlay(live.scene === 'black' ? 'black' : 'pause')} title="Genvej: P" />
      ) : (
        <Quick icon={Pause} label="Pause" color="c-purple" disabled={ending || checking} onClick={() => toggleOverlay('pause')} title="Genvej: P" />
      )}
      <Quick
        icon={live.musicOff ? VolumeX : Music}
        label={live.musicOff ? 'Musik fra' : 'Musik'}
        color={live.musicOff ? 'c-red' : 'c-blue'}
        aria-pressed={!live.musicOff}
        onClick={() => dispatch({ type: 'live.set', patch: { musicOff: !live.musicOff } })}
        title="Baggrundsmusikken til og fra"
      />
      {/* Størst og alene i hjørnet, så tommelfingeren finder den med det samme. Ved siden af ligger Musik, hvor et tryk ved siden af ikke gør skade. */}
      <button
        className={`btn tone c-yellow ${checking ? 'is-on' : ''} min-h-12 min-w-0 flex-[1.45] px-0 py-1 text-lg font-black tracking-wide`}
        aria-pressed={checking}
        disabled={celebrating || (wheel && isTurning(live.wheel))}
        onClick={() => {
          toggleVar()
          scrollToStage()
        }}
        title="VAR-tjek, når nogen brokker sig. Genvej: V"
      >
        VAR
      </button>
    </div>
  )
}

type QuickProps = {
  icon: LucideIcon
  label: string
  color: string
  on?: boolean
  disabled?: boolean
  onClick: () => void
  title: string
  children?: ReactNode
  'aria-label'?: string
  'aria-pressed'?: boolean
}

function Quick({ icon: Icon, label, color, on = false, children, ...button }: QuickProps) {
  return (
    <button className={`btn tone ${color} ${on ? 'is-on' : ''} min-h-12 min-w-0 flex-1 flex-col gap-0.5 px-0 py-1 text-[11px] leading-tight tracking-tight whitespace-nowrap max-[380px]:text-[10px] sm:text-xs`} {...button}>
      <span className="flex items-center gap-1">
        <Icon size={18} />
        {children}
      </span>
      {label}
    </button>
  )
}
