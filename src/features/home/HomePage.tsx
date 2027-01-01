import { isWrestling } from '../../core/belt'
import { Copy, Lock, LockOpen, Pencil, Radio, SlidersHorizontal, Tv } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { DEFAULT_SHOW, deleteResult, fetchActiveShow, fetchResults, fetchShows, setActiveShow, setLocked, type SavedResult, type ShowInfo } from '../../core/shows'
import { supabase } from '../../core/supabase'
import { useHostAuth } from '../../core/useHostAuth'
import { ConfirmDialog } from '../host/ConfirmDialog'
import { LoginForm } from '../host/LoginForm'
import { ResultCard } from '../results/ResultCard'
import { CopyDialog } from './CopyDialog'

/** Forsiden: alle quizzer, hvilken der er aktiv, og de gemte resultater. */
export function HomePage() {
  const { needsLogin, loading, session } = useHostAuth()
  if (loading) return null
  if (needsLogin)
    return (
      <>
        {/* Skærmen kræver ikke login. Den viser den quiz, der er valgt i kontrolpanelet. */}
        <div className="mx-auto mt-16 max-w-sm p-4">
          <Link to="/tv" className="btn tone c-cyan min-h-16 w-full text-xl font-black"><Tv size={24} /> Åbn skærmen</Link>
        </div>
        <LoginForm />
      </>
    )
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 p-3 pt-8 pb-16 sm:p-6">
      <h1 className="font-display text-4xl leading-tight neon-pink sm:text-5xl">MINE QUIZZER</h1>
      {session ? <Shows ownerId={session.user.id} /> : <LocalShow />}
    </div>
  )
}

type Data = { shows: ShowInfo[]; active: string; results: SavedResult[] }

function Shows({ ownerId }: { ownerId: string }) {
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copying, setCopying] = useState<ShowInfo | null>(null)
  const [unlocking, setUnlocking] = useState<ShowInfo | null>(null)
  const [deleting, setDeleting] = useState<SavedResult | null>(null)
  const db = supabase!

  const load = useCallback(async () => {
    try {
      const [shows, active, results] = await Promise.all([fetchShows(db, ownerId), fetchActiveShow(db), fetchResults(db)])
      setData({ shows, active, results })
    } catch (e) {
      setError((e as Error).message)
    }
  }, [db, ownerId])
  useEffect(() => void load(), [load])

  /** Udfører en ændring og henter listen igen. */
  const run = async (change: () => Promise<void>) => {
    setError(null)
    try {
      await change()
    } catch (e) {
      setError((e as Error).message)
    }
    await load()
  }

  return (
    <>
      <p className="text-sm text-white/60">Skærmen på /tv og gæsternes svarskilt viser den quiz, der er valgt her eller øverst i kontrolpanelet.</p>
      {error && <p className="rounded-xl bg-red-900/60 p-3 text-sm">Det gik ikke: {error}</p>}
      {!data && !error && <p className="text-white/60">Henter quizzer…</p>}
      {data?.shows.map((s) => {
        const active = s.id === data.active
        return (
          <section key={s.id} className={`card flex flex-col gap-3 ${active ? 'border-neon-cyan!' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl leading-tight font-black">{s.title}{isWrestling(s.id) && <span className="ml-2 inline-block rounded bg-[#c1121f] px-2 py-0.5 align-middle text-xs text-white">BODYSLAM EDITION</span>}</h2>
                {s.subtitle && <p className="text-sm text-white/60">{s.subtitle}</p>}
              </div>
              <div className="flex shrink-0 gap-1 text-xs font-bold">
                {s.locked && <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><Lock size={12} /> Låst</span>}
                {active && <span className="rounded-full bg-neon-cyan px-3 py-1 text-black">På skærmen</span>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              <Link to={`/host/${s.id}`} className="btn tone c-pink text-sm"><SlidersHorizontal size={18} /> Kontrolpanel</Link>
              <Link to={active ? '/tv' : `/screen/${s.id}`} className="btn tone c-cyan text-sm"><Tv size={18} /> Skærm</Link>
              {!s.locked && <Link to={`/host/${s.id}/indhold`} className="btn tone c-blue text-sm"><Pencil size={18} /> Spørgsmål</Link>}
              {!active && <button className="btn tone c-green text-sm" onClick={() => void run(() => setActiveShow(db, s.id))}><Radio size={18} /> Vis på skærmen</button>}
              <button className="btn tone c-slate text-sm" onClick={() => setCopying(s)}><Copy size={18} /> Kopiér</button>
              {s.locked ? (
                <button className="btn tone c-slate text-sm" onClick={() => setUnlocking(s)}><LockOpen size={18} /> Lås op</button>
              ) : (
                <button className="btn tone c-slate text-sm" onClick={() => void run(() => setLocked(db, s.id, true))}><Lock size={18} /> Lås</button>
              )}
            </div>
            {data.results.filter((r) => r.show_id === s.id).map((r) => (
              <ResultCard key={r.id} result={r} onDelete={() => setDeleting(r)} />
            ))}
          </section>
        )
      })}

      {copying && <CopyDialog show={copying} onClose={() => setCopying(null)} onCopied={() => void run(async () => setCopying(null))} />}
      {unlocking && (
        <ConfirmDialog
          title="Lås quizzen op?"
          confirmLabel="Ja, lås op"
          onCancel={() => setUnlocking(null)}
          onConfirm={() => {
            setUnlocking(null)
            void run(() => setLocked(db, unlocking.id, false))
          }}
        >
          <p>Så kan "{unlocking.title}" rettes og nulstilles igen.</p>
        </ConfirmDialog>
      )}
      {deleting && (
        <ConfirmDialog
          title="Slet resultatet?"
          confirmLabel="Ja, slet"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            setDeleting(null)
            void run(() => deleteResult(db, deleting.id))
          }}
        >
          <p>Resultatet fra "{deleting.title}" slettes. Det kan <b>ikke</b> fortrydes.</p>
        </ConfirmDialog>
      )}
    </>
  )
}

/** Uden database er der kun én quiz, og den ligger i browseren. */
function LocalShow() {
  return (
    <div className="grid gap-3">
      <Link to={`/host/${DEFAULT_SHOW}`} className="btn btn-pink text-lg">Kontrolpanel (host)</Link>
      <Link to={`/screen/${DEFAULT_SHOW}`} className="btn btn-ghost text-lg">Deltagerskærm (TV)</Link>
      <p className="text-sm text-white/40">Lokal tilstand: host og skærm synker kun i samme browser.</p>
    </div>
  )
}
