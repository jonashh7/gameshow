import { Copy, Lock, LockOpen, Pencil, Radio } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { isWrestling } from '../../core/belt'
import { deleteResult, fetchResults, fetchShows, setActiveShow, setLocked, type SavedResult, type ShowInfo } from '../../core/shows'
import { useShow } from '../../core/store'
import { supabase } from '../../core/supabase'
import { ResultCard } from '../results/ResultCard'
import { ConfirmDialog } from './ConfirmDialog'
import { CopyDialog } from './CopyDialog'

type Data = { shows: ShowInfo[]; results: SavedResult[] }

/** Nederst i kontrolpanelet: skift quiz, og kopiér, lås eller ret dem. Skærmen, panelet og svarskiltet følger med. */
export function QuizList({ ownerId, showId, onSwitch }: { ownerId: string; showId: string; onSwitch: (id: string) => void }) {
  const isLive = useShow((s) => s.snapshot.live.isLive && !s.snapshot.locked)
  const [data, setData] = useState<Data | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [switching, setSwitching] = useState<ShowInfo | null>(null)
  const [copying, setCopying] = useState<ShowInfo | null>(null)
  const [unlocking, setUnlocking] = useState<ShowInfo | null>(null)
  const [deleting, setDeleting] = useState<SavedResult | null>(null)
  const db = supabase!

  const load = useCallback(async () => {
    try {
      const [shows, results] = await Promise.all([fetchShows(db, ownerId), fetchResults(db)])
      setData({ shows, results })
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
    void useShow.getState().refresh() // låsen gælder også panelet ovenover
  }
  const switchTo = async (id: string) => {
    setError(null)
    try {
      await setActiveShow(db, id)
      onSwitch(id)
    } catch (e) {
      setError((e as Error).message)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {error && <p className="rounded-xl bg-red-900/60 p-3 text-sm">Det gik ikke: {error}</p>}
      {!data && !error && <p className="text-white/60">Henter quizzer…</p>}
      {data?.shows.map((s) => {
        const active = s.id === showId
        return (
          <section key={s.id} className={`card flex flex-col gap-3 ${active ? 'border-neon-cyan!' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h2 className="text-xl leading-tight font-black">{s.title}{isWrestling(s.id) && <span className="ml-2 inline-block rounded bg-[#c1121f] px-2 py-0.5 align-middle text-xs text-white">BODYSLAM EDITION</span>}</h2>
                {s.subtitle && <p className="text-sm text-white/60">{s.subtitle}</p>}
              </div>
              <div className="flex shrink-0 gap-1 text-xs font-bold">
                {s.locked && <span className="flex items-center gap-1 rounded-full bg-white/10 px-3 py-1"><Lock size={12} /> Låst</span>}
                {active && <span className="rounded-full bg-neon-cyan px-3 py-1 text-black">Bruges nu</span>}
              </div>
            </div>
            {!active && <button className="btn tone c-green" onClick={() => (isLive ? setSwitching(s) : void switchTo(s.id))}><Radio size={18} /> Skift til denne</button>}
            <div className="grid grid-cols-3 gap-2">
              {!s.locked && <Link to={`/host/${s.id}/indhold`} className="btn tone c-blue gap-1.5 px-2! text-sm whitespace-nowrap"><Pencil size={16} className="shrink-0" /> Spørgsmål</Link>}
              <button className="btn tone c-slate gap-1.5 px-2! text-sm whitespace-nowrap" onClick={() => setCopying(s)}><Copy size={18} /> Kopiér</button>
              {s.locked ? (
                <button className="btn tone c-slate gap-1.5 px-2! text-sm whitespace-nowrap" onClick={() => setUnlocking(s)}><LockOpen size={16} className="shrink-0" /> Lås op</button>
              ) : (
                <button className="btn tone c-slate gap-1.5 px-2! text-sm whitespace-nowrap" onClick={() => void run(() => setLocked(db, s.id, true))}><Lock size={18} /> Lås</button>
              )}
            </div>
            {data.results.filter((r) => r.show_id === s.id).map((r) => (
              <ResultCard key={r.id} result={r} onDelete={() => setDeleting(r)} />
            ))}
          </section>
        )
      })}

      {switching && (
        <ConfirmDialog
          title="Skift quiz midt i showet?"
          confirmLabel="Ja, skift"
          onCancel={() => setSwitching(null)}
          onConfirm={() => {
            setSwitching(null)
            void switchTo(switching.id)
          }}
        >
          <p>Skærmen skifter med det samme. Point og hold bliver gemt, så du kan skifte tilbage igen.</p>
        </ConfirmDialog>
      )}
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
    </div>
  )
}
