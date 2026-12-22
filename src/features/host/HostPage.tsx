import { AudioLines, LogOut, Tv } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useShow, type SyncStatus } from '../../core/store'
import { supabase } from '../../core/supabase'
import { createShow } from '../../core/sync/remote'
import { DEFAULT_SUBTITLE, DEFAULT_TITLE } from '../../core/types'
import { useHostAuth } from '../../core/useHostAuth'
import { HistoryPanel } from './HistoryPanel'
import { LiveControls } from './LiveControls'
import { LoginForm } from './LoginForm'
import { RoundsPanel } from './RoundsPanel'
import { currentLiveQuestion, toggleTimer, mediaControl, nextStep, prevStep, revealAnswer, showQuestion } from './liveContent'
import { usePrepared } from './prepared'
import { useContent } from '../../core/contentStore'
import { undoMutation } from './score'
import { SettingsPanel } from './SettingsPanel'
import { TeamsPanel } from './TeamsPanel'
import { WheelPanel } from './WheelPanel'
import { closeWheel, openWheel, spinWheel, stopWheel } from './wheelActions'

export function HostPage() {
  const { showId = '' } = useParams()
  const { needsLogin, loading } = useHostAuth()

  useEffect(() => {
    document.title = 'Host · Gameshow'
  }, [])

  if (loading) return null
  if (needsLogin) return <LoginForm />
  return <HostPanel showId={showId} />
}

function HostPanel({ showId }: { showId: string }) {
  const connect = useShow((s) => s.connect)
  const showExists = useShow((s) => s.showExists)
  const status = useShow((s) => s.status)
  const lastError = useShow((s) => s.lastError)

  const loadContent = useContent((s) => s.load)
  const contentError = useContent((s) => s.error)

  useEffect(() => connect(showId), [connect, showId])
  useEffect(() => {
    void loadContent(showId)
  }, [loadContent, showId])
  useShortcuts()

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-4 p-3 pb-16 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs tracking-widest text-white/50 uppercase">Kontrolpanel</div>
          <h1 className="text-2xl font-black">{showId}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusPill status={status} />
          <button
            className="btn tone c-cyan"
            onClick={() => window.open(`/screen/${showId}`, `screen-${showId}`, 'popup,width=1280,height=720')}
          >
            <Tv size={18} /> Åbn skærm
          </button>
          <Link to={`/host/${showId}/intro`} className="btn tone c-purple">
            <AudioLines size={18} /> Intro-timing
          </Link>
          {supabase && (
            <button className="btn tone c-slate" onClick={() => void supabase!.auth.signOut()} title="Log ud">
              <LogOut size={18} />
            </button>
          )}
        </div>
      </header>

      {lastError && (
        <div className="rounded-xl bg-red-900/60 p-3 text-sm">
          Kunne ikke gemme i databasen: {lastError}. Skærmen på denne computer er stadig opdateret.
        </div>
      )}

      {contentError && <div className="rounded-xl bg-red-900/60 p-3 text-sm">Indhold: {contentError}</div>}

      {!showExists ? (
        <CreateShow showId={showId} />
      ) : (
        <>
          <LiveControls />
          <WheelPanel />
          <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[3fr_2fr]">
            <RoundsPanel showId={showId} />
            <div className="flex flex-col gap-4">
              <TeamsPanel />
              <HistoryPanel />
              <SettingsPanel />
            </div>
          </div>
          <p className="text-center text-xs text-white/40">
            Genveje: L gå live (med intro) · I spil intro · R vis runde · S pointtavle · P pause/fortsæt · B sort skærm · Ctrl+Z fortryd · N send
            forberedt spørgsmål · Mellemrum/→ næste trin (start/pause på timeren) · ← tilbage · A afslør svar · H lykkehjul · C chancehjul (mellemrum = SPIN/STOP) · M afspil/pause
          </p>
          <p className="flex justify-center gap-4 text-center text-xs text-white/40">
            <Link to="/" className="underline">
              Forside
            </Link>
          </p>
        </>
      )}
    </div>
  )
}

function StatusPill({ status }: { status: SyncStatus }) {
  const map: Record<SyncStatus, [string, string]> = {
    local: ['Lokal (kun denne computer)', 'bg-yellow-400'],
    connecting: ['Forbinder…', 'bg-yellow-400'],
    online: ['Online', 'bg-green-400'],
    offline: ['Offline: kører lokalt', 'bg-red-500'],
  }
  const [label, dot] = map[status]
  return (
    <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm">
      <span className={`size-2 rounded-full ${dot}`} />
      {label}
    </span>
  )
}

function CreateShow({ showId }: { showId: string }) {
  const refresh = useShow((s) => s.refresh)
  const [error, setError] = useState<string | null>(null)
  return (
    <section className="card flex flex-col gap-3">
      <p>
        Showet <b>{showId}</b> findes ikke i databasen endnu.
      </p>
      <button
        className="btn btn-pink"
        onClick={async () => {
          try {
            await createShow(supabase!, showId, DEFAULT_TITLE, DEFAULT_SUBTITLE)
            await refresh()
          } catch (e) {
            setError((e as Error).message)
          }
        }}
      >
        Opret show
      </button>
      {error && <p className="text-red-400">{error}</p>}
    </section>
  )
}

/** Tastaturgenveje til laptoppen. Ignoreres, mens man skriver i et felt. */
function useShortcuts() {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable) return
      const { snapshot, dispatch } = useShow.getState()
      const live = snapshot.live
      const key = e.key.toLowerCase()

      if ((e.ctrlKey || e.metaKey) && key === 'z') {
        e.preventDefault()
        const m = undoMutation(snapshot.events)
        if (m) dispatch(m)
        return
      }
      if (e.ctrlKey || e.metaKey || e.altKey) return

      if (key === 'l' && !live.isLive)
        dispatch({ type: 'live.set', patch: { isLive: true, scene: 'intro', introStartedAt: Date.now(), resumeScene: null } })
      if (!live.isLive) return
      if (key === 'i') dispatch({ type: 'live.set', patch: { scene: 'intro', introStartedAt: Date.now(), resumeScene: null } })
      const interrupted = live.scene === 'pause' || live.scene === 'black'
      const resumeTo = live.resumeScene ?? 'scoreboard'
      if (key === 'h' || key === 'c') return live.scene === 'wheel' ? closeWheel() : openWheel(key === 'h' ? 'lucky' : 'chance')
      if (live.scene === 'wheel') {
        // Spørgsmålet ligger skjult bag hjulet, så dets genveje er slået fra.
        if (key === ' ' && !e.repeat) {
          e.preventDefault()
          const spin = live.wheel.spin
          if (spin && spin.stoppedAt === null) stopWheel()
          else spinWheel()
        }
        if ([' ', 'arrowright', 'arrowleft', 'a', 'm', 'n'].includes(key)) return
      }
      if (live.scene === 'winner' && [' ', 'arrowright', 'arrowleft', 'a', 'm', 'n'].includes(key)) return // afslutningen afbrydes ikke ved et uheld
      if (key === 'r' && live.content) dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null } })
      if (key === ' ' || key === 'arrowright') {
        e.preventDefault()
        if (live.content?.kind === 'timer') {
          if (key === ' ' && !e.repeat) toggleTimer()
        } else nextStep()
      }
      if (key === 'arrowleft') prevStep()
      if (key === 'a') revealAnswer()
      if (key === 'm') {
        const cur = currentLiveQuestion()
        if (cur?.q.media && cur.q.media.kind !== 'image') mediaControl(cur.live.mediaPlaying ? 'pause' : 'play')
      }
      if (key === 'n') {
        const { roundId, questionId } = usePrepared.getState()
        const c = useContent.getState().content
        const r = c.rounds.find((x) => x.id === roundId)
        const q = c.questions.find((x) => x.id === questionId)
        if (r && q) showQuestion(r, q)
      }
      if (key === 's') dispatch({ type: 'live.set', patch: { scene: 'scoreboard', resumeScene: null } })
      if (key === 'p')
        dispatch({
          type: 'live.set',
          patch: interrupted ? { scene: resumeTo, resumeScene: null } : { scene: 'pause', resumeScene: live.scene },
        })
      if (key === 'b')
        dispatch({
          type: 'live.set',
          patch:
            live.scene === 'black'
              ? { scene: resumeTo, resumeScene: null }
              : { scene: 'black', resumeScene: interrupted ? live.resumeScene : live.scene },
        })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
