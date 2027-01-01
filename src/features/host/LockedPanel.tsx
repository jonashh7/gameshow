import { Home, Lock } from 'lucide-react'
import { Link } from 'react-router'
import { standings } from '../../core/scores'
import { useShow } from '../../core/store'
import { SaveResult } from '../results/SaveResult'

/** Kontrolpanelet for en låst quiz: stillingen kan ses og gemmes, men intet kan ændres. */
export function LockedPanel() {
  const { title, teams, events } = useShow((s) => s.snapshot)
  return (
    <section className="card flex flex-col gap-3">
      <h2 className="flex items-center gap-2 text-xl font-black"><Lock size={20} /> {title} er låst</h2>
      <p className="text-white/70">Den er gemt, som den var, og kan ikke ændres eller nulstilles. Vil du spille den igen, så kopiér den under Skift quiz.</p>
      {standings(teams, events).map((r) => (
        <div key={r.team.id} className="flex justify-between gap-3 font-bold">
          <span>{r.rank}. {r.team.name}</span>
          <span className="tabular-nums">{r.score} point</span>
        </div>
      ))}
      <SaveResult />
      <Link to="/" className="btn tone c-slate"><Home size={18} /> Forside</Link>
    </section>
  )
}
