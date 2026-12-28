import { useShow } from '../../core/store'
import { powerupsOf, START_PERKS, WHEEL_FIELDS } from '../../core/wheel'
import { TeamBadge } from '../screen/Scenes'
import { togglePerk } from './wheelActions'

/** Startfordele: ét tryk giver holdet fordelen og viser den på skærmen. Et tryk mere tager den tilbage. */
export function PerksPicker() {
  const teams = useShow((s) => s.snapshot.teams)
  return (
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-1 sm:gap-3">
      {[...teams]
        .sort((a, b) => a.sort - b.sort)
        .map((t) => {
          const owned = powerupsOf(t)
          return (
            <div key={t.id} className="flex min-w-0 flex-col gap-1.5 rounded-xl border-l-8 bg-black/30 p-1.5 sm:gap-2 sm:p-3" style={{ borderColor: t.color }}>
              <div className="flex items-center gap-2 sm:gap-3">
                <TeamBadge team={t} size={28} />
                <span className="min-w-0 truncate text-sm font-extrabold sm:text-lg">{t.name}</span>
              </div>
              <div className="grid gap-1.5 sm:grid-cols-3 sm:gap-2">
                {START_PERKS.map((k) => (
                  <button
                    key={k}
                    className={`btn tone c-purple min-h-11 min-w-0 justify-start gap-1.5 px-2 py-1 text-xs whitespace-nowrap sm:min-h-18 sm:flex-col sm:justify-center sm:gap-0 sm:text-sm ${owned[k] > 0 ? 'solid' : ''}`}
                    aria-pressed={owned[k] > 0}
                    title={WHEEL_FIELDS[k].text}
                    onClick={() => togglePerk(t, k)}
                  >
                    <span className="text-lg leading-tight sm:text-2xl">{WHEEL_FIELDS[k].icon}</span>
                    {WHEEL_FIELDS[k].name}
                    {owned[k] > 0 && ' ✓'}
                  </button>
                ))}
              </div>
            </div>
          )
        })}
    </div>
  )
}
