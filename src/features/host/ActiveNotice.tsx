import { useEffect, useState } from 'react'
import { fetchActiveShow, setActiveShow } from '../../core/shows'
import { supabase } from '../../core/supabase'

/** Advarer, hvis /tv og gæsternes svarskilt følger en anden quiz end den, der styres her. */
export function ActiveNotice({ showId }: { showId: string }) {
  const [active, setActive] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => void fetchActiveShow(supabase).then(setActive), [])
  if (!supabase || active === null || active === showId) return null
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-yellow-900/50 p-3 text-sm">
      <span className="min-w-0 flex-1">{error ?? 'Denne quiz er ikke den aktive. /tv og gæsternes svarskilt følger en anden.'}</span>
      <button className="btn tone c-green text-sm" onClick={() => void setActiveShow(supabase!, showId).then(() => setActive(showId), (e: Error) => setError(e.message))}>
        Gør den aktiv
      </button>
    </div>
  )
}
