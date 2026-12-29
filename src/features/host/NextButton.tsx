import {
  ChevronRight, Clapperboard, Crown, Eye, FerrisWheel, Hourglass, LayoutGrid, Lightbulb, Play, Radio, Send, SkipForward, Timer, Trophy, Users, type LucideIcon,
} from 'lucide-react'
import { createElement, useEffect, useRef, useState } from 'react'
import { useContent } from '../../core/contentStore'
import { nextAction, type NextAction } from '../../core/nextAction'
import { useShow } from '../../core/store'
import { useTimerLeft } from '../../core/useTimerLeft'
import { usePrepared } from './prepared'
import { runNext } from './runNext'
import { scrollToStage } from './scrollToStage'
import { WinnerDialog } from './WinnerDialog'

/** Et hurtigt dobbelttryk må ikke springe det næste skridt over. */
const GUARD_MS = 600

function iconOf({ run, color }: NextAction): LucideIcon {
  if (!run) return Hourglass
  if (color === 'slate') return SkipForward
  switch (run.do) {
    case 'live': return Radio
    case 'intro': case 'round-intro': case 'news': case 'wanted': case 'rules': return Clapperboard
    case 'answer': return Eye
    case 'question': return Send
    case 'winner': return Crown
    case 'board': case 'pick-tile': return LayoutGrid
    case 'timer-ready': return Timer
    case 'step': return Lightbulb
    case 'resume': case 'open': case 'prize-wheel': return Play
    case 'wheel-team': case 'task-team': return Users
    case 'race': case 'scoreboard': return Trophy
    case 'closeWheel': return FerrisWheel
    default: return ChevronRight
  }
}

/** Den store knap øverst, som bliver stående, når man ruller: den fører videre til næste svar, spørgsmål og runde. Mellemrum og → gør det samme. */
export function NextButton() {
  const snapshot = useShow((s) => s.snapshot)
  const content = useContent((s) => s.content)
  const prepared = usePrepared()
  const { live } = snapshot
  const timeLeft = useTimerLeft(live.content?.kind === 'timer' ? live.content : null)

  // Nogle skridt skifter af sig selv, når en sang, rejse eller opbremsning er slut.
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!live.isLive) return
    const id = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(id)
  }, [live.isLive])

  const action = nextAction({
    snapshot,
    content,
    now,
    timeLeft,
    tileId: prepared.roundId === live.content?.roundId ? prepared.questionId : null,
  })
  const [confirmWinner, setConfirmWinner] = useState(false)
  const { run } = action
  const blocked = run?.do === 'winner' && snapshot.teams.length === 0
  const lastPress = useRef(0)

  const press = () => {
    if (!run || blocked || confirmWinner) return
    const t = Date.now()
    if (t - lastPress.current < GUARD_MS) return
    lastPress.current = t
    if (run.do === 'winner') setConfirmWinner(true)
    else {
      runNext(run)
      // Er der rullet ned, skal det nye skridt være fremme med det samme.
      if (run.do !== 'pick-tile') scrollToStage()
    }
    setNow(Date.now())
  }

  const latest = useRef(press)
  useEffect(() => {
    latest.current = press
  })
  const isLive = live.isLive
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== ' ' && e.key !== 'ArrowRight') return
      const el = e.target as HTMLElement
      if (['INPUT', 'TEXTAREA', 'SELECT', 'SUMMARY'].includes(el.tagName) || el.isContentEditable || el.closest('[role=dialog]')) return
      if (e.ctrlKey || e.metaKey || e.altKey || !isLive) return // showet går kun live med et rigtigt tryk
      e.preventDefault()
      if (!e.repeat) latest.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isLive])

  return (
    <>
      <div className="sticky top-0 z-40 -mx-2 bg-night px-2 pt-[max(0.25rem,env(safe-area-inset-top))] pb-1 sm:-mx-6 sm:px-6 sm:py-2">
        <button
          data-next
          className={`btn tone c-${action.color} ${run ? 'solid' : ''} flex min-h-18 w-full gap-4 disabled:opacity-60`}
          disabled={!run || blocked}
          onClick={press}
          title="Genvej: mellemrum / →"
        >
          {createElement(iconOf(action), { size: 30, className: 'shrink-0' })}
          <span className="flex min-w-0 flex-col items-start text-left leading-tight">
            <span className="line-clamp-2 text-xl font-black sm:text-2xl">{action.label}</span>
            {(blocked || action.hint) && <span className="max-w-full truncate text-sm font-semibold opacity-75">{blocked ? 'Tilføj et hold først' : action.hint}</span>}
          </span>
        </button>
      </div>
      {confirmWinner && (
        <WinnerDialog
          onCancel={() => setConfirmWinner(false)}
          onConfirm={() => {
            setConfirmWinner(false)
            if (run?.do === 'winner') runNext(run)
          }}
        />
      )}
    </>
  )
}
