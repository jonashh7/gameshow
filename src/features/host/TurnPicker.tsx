import type { CSSProperties } from 'react'
import { useShow } from '../../core/store'
import { teamOrder } from './liveContent'

/** Tydelig visning af, hvis tur det er. Tryk på et hold for at give det turen. */
export function TurnPicker({ label, active, onPick }: { label: string; active: string | null; onPick: (teamId: string) => void }) {
  const teams = useShow((s) => s.snapshot.teams)
  if (teams.length === 0) return <p className="text-sm text-white/50">Tilføj hold for at vise, hvis tur det er.</p>
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] leading-none font-semibold tracking-widest sm:text-xs text-white/50 uppercase">{label}</span>
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        {teamOrder(teams).map((id) => {
          const t = teams.find((x) => x.id === id)!
          return (
            <button
              key={id}
              aria-pressed={id === active}
              className={`btn tone min-h-11 min-w-0 sm:min-h-12 ${id === active ? 'is-on' : ''}`}
              style={{ '--c': t.color } as CSSProperties}
              onClick={() => onPick(id)}
            >
              <span className="truncate">{t.name}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
