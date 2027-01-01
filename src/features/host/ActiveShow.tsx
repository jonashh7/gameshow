import { Tv } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import { fetchShows, setActiveShow, showLabel, type ShowInfo } from '../../core/shows'
import { supabase } from '../../core/supabase'
import { useHostAuth } from '../../core/useHostAuth'

/** Vælger, hvilken quiz skærmen på /tv og gæsternes svarskilt viser. Panelet følger med over på den. */
export function ActiveShow({ showId, active, onActive }: { showId: string; active: string | null; onActive: (id: string) => void }) {
  const { session } = useHostAuth()
  const ownerId = session?.user.id
  const navigate = useNavigate()
  const [shows, setShows] = useState<ShowInfo[]>([])
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (supabase && ownerId) fetchShows(supabase, ownerId).then(setShows, (e: Error) => setError(e.message))
  }, [ownerId])

  if (!supabase || active === null) return null

  const choose = async (id: string) => {
    setBusy(true)
    setError(null)
    try {
      await setActiveShow(supabase!, id)
      onActive(id)
      if (id !== showId) navigate(`/host/${id}`)
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex items-center gap-2 text-sm font-bold">
        <Tv size={18} className="shrink-0 text-neon-cyan" />
        <span className="shrink-0">På skærmen</span>
        <select className="min-h-11 min-w-0 flex-1 rounded-xl bg-white/10 px-3 text-base [&>option]:text-black" value={active} disabled={busy} onChange={(e) => void choose(e.target.value)}>
          {!shows.some((s) => s.id === active) && <option value={active}>{active}</option>}
          {shows.map((s) => <option key={s.id} value={s.id}>{showLabel(s)}</option>)}
        </select>
      </label>
      {active !== showId && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-yellow-900/50 p-3 text-sm">
          <span className="min-w-40 flex-1">Skærmen viser en anden quiz end den, du styrer her.</span>
          <button className="btn tone c-green text-sm" disabled={busy} onClick={() => void choose(showId)}>Vis denne på skærmen</button>
          <button className="btn tone c-slate text-sm" onClick={() => navigate(`/host/${active}`)}>Styr den anden</button>
        </div>
      )}
      {error && <p className="rounded-xl bg-red-900/60 p-3 text-sm">Det gik ikke: {error}</p>}
    </div>
  )
}
