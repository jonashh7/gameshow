import { SlidersHorizontal, Tv } from 'lucide-react'
import { Link } from 'react-router'
import { isRemote } from '../../core/supabase'

/** Forsiden: TV eller kontrolpanel. Hvilken quiz det er, vælges nederst i kontrolpanelet. */
export function HomePage() {
  return (
    <div className="mx-auto flex max-w-md flex-col gap-6 p-6 pt-16">
      <h1 className="font-display text-5xl leading-tight neon-pink">GAMESHOW</h1>
      <div className="grid gap-4">
        <Link to="/tv" className="btn tone c-cyan min-h-24 text-2xl font-black"><Tv size={32} /> TV</Link>
        <Link to="/vaert" className="btn tone c-pink min-h-24 text-2xl font-black"><SlidersHorizontal size={32} /> Kontrolpanel</Link>
      </div>
      {!isRemote && <p className="text-sm text-white/40">Lokal tilstand: kontrolpanel og TV synker kun i samme browser.</p>}
    </div>
  )
}
