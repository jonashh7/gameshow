import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useShow, type SyncStatus } from '../../core/store'
import { supabase } from '../../core/supabase'
import { createShow } from '../../core/sync/remote'
import { useHostAuth } from '../../core/useHostAuth'
import { HistoryPanel } from './HistoryPanel'
import { LiveControls } from './LiveControls'
import { LoginForm } from './LoginForm'
import { undoMutation } from './score'
import { SettingsPanel } from './SettingsPanel'
import { TeamsPanel } from './TeamsPanel'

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

  useEffect(() => connect(showId), [connect, showId])
  useShortcuts()

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 p-3 pb-16 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="text-xs tracking-widest text-white/50 uppercase">Kontrolpanel</div>
          <h1 className="text-2xl font-black">{showId}</h1>
        </div>
        <div className="flex items-center gap-2">
          <StatusPill status={status} />
          <button
            className="btn btn-ghost"
            onClick={() => window.open(`/screen/${showId}`, `screen-${showId}`, 'popup,width=1280,height=720')}
          >
            Åbn skærm ↗
          </button>
          {supabase && (
            <button className="btn btn-ghost" onClick={() => void supabase!.auth.signOut()}>
              Log ud
            </button>
          )}
        </div>
      </header>

      {lastError && (
        <div className="rounded-xl bg-red-900/60 p-3 text-sm">
          Kunne ikke gemme i databasen: {lastError}. Skærmen på denne computer er stadig opdateret.
        </div>
      )}

      {!showExists ? (
        <CreateShow showId={showId} />
      ) : (
        <>
          <LiveControls />
          <TeamsPanel />
          <HistoryPanel />
          <SettingsPanel />
          <p className="text-center text-xs text-white/40">
            Genveje: L gå live · S pointtavle · P pause/fortsæt · B sort skærm · Ctrl+Z fortryd
          </p>
          <p className="text-center text-xs text-white/40">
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
            await createShow(supabase!, showId, 'Nytårs Gameshow 2026')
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

      if (key === 'l') dispatch({ type: 'live.set', patch: { isLive: true } })
      if (!live.isLive) return
      const interrupted = live.scene === 'pause' || live.scene === 'black'
      const resumeTo = live.resumeScene ?? 'scoreboard'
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
