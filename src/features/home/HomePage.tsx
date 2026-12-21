import { useState } from 'react'
import { Link } from 'react-router'
import { isRemote } from '../../core/supabase'

export const DEFAULT_SHOW = 'nytaar-2026'

export function HomePage() {
  const [showId, setShowId] = useState(DEFAULT_SHOW)
  const id = showId.trim().toLowerCase().replace(/[^a-z0-9-]/g, '-')
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 p-6 pt-16">
      <h1 className="font-display text-5xl leading-tight neon-pink">GAMESHOW</h1>
      <label className="flex flex-col gap-1 text-sm text-white/60">
        Show
        <input className="rounded-xl bg-white/10 px-4 py-3 text-base text-white" value={showId} onChange={(e) => setShowId(e.target.value)} />
      </label>
      <div className="grid gap-3">
        <Link to={`/host/${id}`} className="btn btn-pink text-lg">
          Kontrolpanel (host)
        </Link>
        <Link to={`/screen/${id}`} className="btn btn-ghost text-lg">
          Deltagerskærm (TV)
        </Link>
      </div>
      <p className="text-sm text-white/40">
        {isRemote ? 'Forbundet til Supabase.' : 'Lokal tilstand: host og skærm synker kun i samme browser.'}
      </p>
    </div>
  )
}
