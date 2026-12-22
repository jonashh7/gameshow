import { isUndone } from '../../core/scores'
import { useShow } from '../../core/store'
import { fmt } from './score'

export function HistoryPanel() {
  const { teams, events } = useShow((s) => s.snapshot)
  const recent = events.slice(-12).reverse()
  if (recent.length === 0) return null
  return (
    <section className="card">
      <h2 className="mb-2 text-lg font-extrabold">Historik</h2>
      <ul className="flex flex-col gap-1 text-sm">
        {recent.map((e) => {
          const t = teams.find((x) => x.id === e.teamId)
          const undone = isUndone(events, e.id)
          return (
            <li key={e.id} className={`flex justify-between gap-2 ${undone ? 'text-white/35 line-through' : ''}`}>
              <span>
                <span className="mr-2 inline-block size-2 rounded-full" style={{ background: t?.color }} />
                {t?.name ?? 'Slettet hold'}
                {e.undoOf && <span className="text-white/50"> (fortrudt)</span>}
                {!e.undoOf && e.reason && <span className="text-white/50"> ({e.reason})</span>}
              </span>
              <span className="font-bold tabular-nums">{fmt(e.delta)}</span>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
