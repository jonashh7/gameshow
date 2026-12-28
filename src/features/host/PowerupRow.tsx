import { Minus, Plus } from 'lucide-react'
import { useShow } from '../../core/store'
import type { Team } from '../../core/types'
import { POWERUP_KINDS as KINDS, powerupsOf, WHEEL_FIELDS } from '../../core/wheel'
import { activatePowerup, adjustPowerup, disarmDouble, powerupsAllowed } from './wheelActions'

/** Holdets power-ups. Når holdet siger, at de bruger en, trykker hosten "Brug". */
export function PowerupRow({ team, doubled, editing }: { team: Team; doubled: boolean; editing: boolean }) {
  const live = useShow((s) => s.snapshot.live)
  const p = powerupsOf(team)
  const allowed = powerupsAllowed(live)
  const owned = KINDS.filter((k) => p[k] > 0)
  if (!doubled && !owned.length && !editing) return null

  return (
    <div className="mt-1 flex flex-col gap-2 sm:mt-1.5">
      {doubled && (
        <div className="flex items-center justify-between gap-2 rounded-lg bg-yellow-400/15 px-3 py-2 text-sm font-semibold text-yellow-200">
          {WHEEL_FIELDS.double.icon} Double Up er i spil
          <button className="btn tone c-slate min-h-9 px-3" onClick={() => disarmDouble(team, true)}>
            Fortryd
          </button>
        </div>
      )}
      {!editing && owned.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          {p.time > 0 && (
            <span className="text-sm font-semibold text-cyan-200" title={WHEEL_FIELDS.time.text}>
              {WHEEL_FIELDS.time.icon} <span className="hidden sm:inline">Ekstra tid</span>
            </span>
          )}
          {owned.filter((k) => k !== 'time').map((k) => (
            <button
              key={k}
              className={`btn tone min-h-9 gap-1 px-2 py-0 text-sm whitespace-nowrap sm:min-h-10 sm:px-4 ${k === 'double' ? 'c-yellow' : 'c-cyan'}`}
              disabled={!allowed || (k === 'double' && doubled)}
              title={!allowed ? 'Power-ups er slået fra i denne runde' : undefined}
              aria-label={`Brug ${WHEEL_FIELDS[k].name}`}
              onClick={() => activatePowerup(team, k)}
            >
              {WHEEL_FIELDS[k].icon}
              <span>
                Brug<span className="hidden sm:inline">: {WHEEL_FIELDS[k].name}</span>
              </span>
              {p[k] > 1 && ` (${p[k]})`}
            </button>
          ))}
          {!allowed && <span className="hidden text-xs text-white/50 sm:inline">Ingen power-ups i denne runde</span>}
        </div>
      )}
      {editing &&
        // Double Up er taget af hjulene og vises kun, hvis holdet allerede har én.
        KINDS.filter((k) => k !== 'double' || p.double > 0).map((k) => (
          <div key={k} className="flex items-center justify-between gap-2 text-sm">
            <span>
              {WHEEL_FIELDS[k].icon} {WHEEL_FIELDS[k].name}
            </span>
            <span className="flex items-center gap-2">
              <button className="btn tone c-slate min-h-10 w-11 px-0" aria-label={`Fjern ${WHEEL_FIELDS[k].name}`} disabled={p[k] === 0} onClick={() => adjustPowerup(team, k, -1)}>
                <Minus size={16} />
              </button>
              <span className="w-6 text-center text-lg font-bold tabular-nums">{p[k]}</span>
              <button className="btn tone c-slate min-h-10 w-11 px-0" aria-label={`Giv ${WHEEL_FIELDS[k].name}`} onClick={() => adjustPowerup(team, k, 1)}>
                <Plus size={16} />
              </button>
            </span>
          </div>
        ))}
    </div>
  )
}
