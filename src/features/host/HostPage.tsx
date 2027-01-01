import { ChevronDown, Home, LifeBuoy, LogOut, Settings, Tv, type LucideIcon } from 'lucide-react'
import { introPatch } from './liveContent'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router'
import { useShow, type SyncStatus } from '../../core/store'
import { supabase } from '../../core/supabase'
import { createShow } from '../../core/sync/remote'
import { DEFAULT_SUBTITLE, DEFAULT_TITLE } from '../../core/types'
import { useHostAuth } from '../../core/useHostAuth'
import { useActiveShow } from '../../core/useActiveShow'
import { ActiveShow } from './ActiveShow'
import { LockedPanel } from './LockedPanel'
import { HistoryPanel } from './HistoryPanel'
import { ScreenPanel } from './ScreenPanel'
import { LoginForm } from './LoginForm'
import { NextButton } from './NextButton'
import { RoundsPanel } from './RoundsPanel'
import { currentLiveQuestion, goBack, mediaControl, markWrong, revealAnswer, showQuestion, toggleOverlay, toggleTimer, toggleVar } from './liveContent'
import { usePrepared } from './prepared'
import { isVar } from '../../core/varCheck'
import { timerLeft } from '../../core/content'
import { useContent } from '../../core/contentStore'
import { undoMutation } from './score'
import { SettingsPanel } from './SettingsPanel'
import { SongFiles } from './SongFiles'
import { AddTeam } from './TeamsPanel'
import { ControlDock } from './ControlDock'
import { useStepTracker } from './stepHistory'
import { useWakeLock } from '../useWakeLock'
import { StagePanel } from './StagePanel'
import { LuckyFields } from './WheelPanel'
import { closeWheel, openWheel, spinWheel, stopWheel } from './wheelActions'

export function HostPage() {
  const { showId = '' } = useParams()
  const { needsLogin, loading } = useHostAuth()

  useEffect(() => {
    document.title = 'Host · Gameshow'
  }, [])

  if (loading) return null
  if (needsLogin) return <LoginForm />
  return <HostPanel key={showId} showId={showId} />
}

function HostPanel({ showId }: { showId: string }) {
  const connect = useShow((s) => s.connect)
  const showExists = useShow((s) => s.showExists)
  const status = useShow((s) => s.status)
  const locked = useShow((s) => s.snapshot.locked)
  const pending = useShow((s) => s.pending)
  const live = useShow((s) => s.snapshot.live)
  const lastError = useShow((s) => s.lastError)

  const loadContent = useContent((s) => s.load)
  const contentError = useContent((s) => s.error)

  useEffect(() => connect(showId), [connect, showId])
  useEffect(() => {
    void loadContent(showId)
  }, [loadContent, showId])
  const [active, setActive] = useActiveShow()
  const activeShow = <ActiveShow showId={showId} active={active} onActive={setActive} />
  useShortcuts()
  useStepTracker(showId)
  useWakeLock(live.isLive && !locked)

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-2 p-2 pb-10 sm:gap-3 sm:px-6 sm:py-3" data-host>
      {/* På telefon er pladsen til knapperne. Linjen kommer kun frem under showet, hvis noget er galt med forbindelsen. */}
      <header className={`flex flex-wrap items-center justify-between gap-2 ${live.isLive && status === 'online' && !pending ? 'max-sm:hidden' : ''}`}>
        <h1 className="flex w-full items-center gap-2 text-sm font-black sm:w-auto sm:gap-3 sm:text-lg">
          Kontrolpanel {live.isLive && <span className="rounded bg-red-600 px-2 py-0.5 text-xs tracking-wider">● LIVE</span>}
          <StatusPill status={status} pending={pending} />
        </h1>
        {/* Skærmen åbnes på computeren. På telefon og tablet ville den bare lægge sig oven på panelet. */}
        <button
          className="btn tone c-cyan hidden min-h-10 text-sm sm:inline-flex pointer-coarse:hidden"
          onClick={() => window.open(import.meta.env.BASE_URL + (active === showId ? 'tv' : `screen/${showId}`), `screen-${active === showId ? 'tv' : showId}`, 'popup,width=1280,height=720')}
        >
          <Tv size={18} /> Åbn skærm
        </button>
      </header>

      {lastError && (
        <div className="rounded-xl bg-red-900/60 p-3 text-sm">
          Databasen afviste en ændring: {lastError}. Tjek, at point og hold passer.
        </div>
      )}

      {contentError && <div className="rounded-xl bg-red-900/60 p-3 text-sm">Indhold: {contentError}</div>}

      {/* Under showet ligger valget i opsætningen, så skærmen ikke skiftes ved et uheld. */}
      {(!live.isLive || locked || (active !== null && active !== showId)) && activeShow}

      {!showExists ? (
        <CreateShow showId={showId} />
      ) : locked ? (
        <LockedPanel />
      ) : (
        <>
          {/* Næste øverst, det, der sker lige nu, i midten, og point og nødknapper nederst. Resten er reserve. */}
          <NextButton />
          {/* Med fingrene skal pointene altid ligge samme sted: nederst på skærmen. */}
          <div className={`flex flex-col gap-2 sm:gap-3 ${live.isLive ? 'pointer-coarse:min-h-[calc(100dvh-5.75rem)]' : ''}`}>
            <StagePanel showId={showId} />
            <div className="grow" />
            <ControlDock />
          </div>

          <Fold title="Hvis noget går galt" icon={LifeBuoy}>
            <p className="mb-3 text-sm text-white/60">Skift billede på skærmen, gå et skridt tilbage, eller spring til en anden runde.</p>
            <div className="grid grid-cols-1 items-start gap-3 lg:grid-cols-2">
              <ScreenPanel />
              <RoundsPanel showId={showId} />
            </div>
          </Fold>
          <Fold title="Opsætning og historik" icon={Settings}>
            {live.isLive && active === showId && <div className="mb-4">{activeShow}</div>}
            <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
              <SettingsPanel />
              <div className="flex min-w-0 flex-col gap-4">
                <SongFiles />
                <section className="card flex flex-col gap-3">
                  {live.isLive && <AddTeam />}
                  <LuckyFields />
                </section>
                <HistoryPanel />
              </div>
            </div>
            <p className="mt-4 text-center text-xs text-white/40">
              Genveje: L gå live (med intro) · I spil intro · R vis runde · S pointtavle · P pause/fortsæt · B sort skærm · V VAR-tjek · Ctrl+Z fortryd · N send
              forberedt spørgsmål · Mellemrum/→ den store Næste-knap · ← et skridt tilbage · A afslør svar · F forkert svar · H lykkehjul · J taberhjul · M afspil/pause · T ur og hjul: start/stop
            </p>
            <div className="mt-4 flex justify-center gap-2">
              <Link to="/" className="btn tone c-slate text-sm">
                <Home size={18} /> Forside
              </Link>
              {supabase && (
                <button className="btn tone c-slate text-sm" onClick={() => void supabase!.auth.signOut()}>
                  <LogOut size={18} /> Log ud
                </button>
              )}
            </div>
          </Fold>
        </>
      )}
    </div>
  )
}

/** Sammenklappet del. Indholdet tegnes kun, mens den er åben. */
function Fold({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  const [open, setOpen] = useState(false)
  return (
    <section className="rounded-2xl border border-white/10">
      <button className="flex min-h-12 w-full items-center gap-2 px-4 py-2 text-left text-sm font-bold text-white/60" aria-expanded={open} onClick={() => setOpen(!open)}>
        <Icon size={18} /> {title}
        <ChevronDown size={18} className={`ml-auto transition ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <div className="px-3 pb-3 sm:px-4 sm:pb-4">{children}</div>}
    </section>
  )
}

function StatusPill({ status, pending }: { status: SyncStatus; pending: number }) {
  const map: Record<SyncStatus, [string, string]> = {
    local: ['Kun denne computer', 'bg-yellow-400'],
    connecting: ['Forbinder…', 'bg-yellow-400'],
    online: ['Online', 'bg-green-400'],
    offline: [pending ? `Offline: ${pending} venter på nettet` : 'Offline: kører lokalt', 'bg-red-500'],
  }
  const [label, dot] = map[status]
  return (
    <span className="flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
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

/** Tastaturgenveje til laptoppen. Ignoreres, mens man skriver i et felt. Mellemrum og → hører til NextButton. */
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
        dispatch({ type: 'live.set', patch: { isLive: true, ...introPatch() } })
      if (!live.isLive) return
      if (key === 'i') dispatch({ type: 'live.set', patch: introPatch() })
      if (key === 'h' || key === 'j') return live.scene === 'wheel' ? closeWheel() : openWheel(key === 'h' ? 'chance' : 'lucky')
      if (key === 't' && !e.repeat) {
        const { spin } = live.wheel
        if (live.scene === 'wheel') return spin && spin.stoppedAt === null ? stopWheel() : spinWheel()
        const t = live.content?.kind === 'timer' ? live.content : null
        if (live.scene === 'content' && t && timerLeft(t, Date.now()) > 0) toggleTimer()
      }
      if (key === 'v' && !e.repeat) return toggleVar()
      if (live.scene === 'wheel' || isVar(live.scene)) {
        // Spørgsmålet ligger skjult bag hjulet eller VAR-tjekket, så dets genveje er slået fra.
        if (['a', 'm', 'n', 'f'].includes(key)) return
      }
      if (live.scene === 'winner' && ['arrowleft', 'a', 'm', 'n', 'f'].includes(key)) return // afslutningen afbrydes ikke ved et uheld
      if (key === 'r' && live.content) dispatch({ type: 'live.set', patch: { scene: 'content', resumeScene: null } })
      if (key === 'arrowleft') goBack()
      if (key === 'a') revealAnswer()
      if (key === 'f' && !e.repeat) markWrong()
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
      if (key === 'p') toggleOverlay(live.scene === 'black' ? 'black' : 'pause') // P fører også væk fra den sorte skærm
      if (key === 'b') toggleOverlay('black')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
}
