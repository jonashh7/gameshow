import { useShow } from '../../core/store'
import { powerupsOf, START_PERKS, WHEEL_FIELDS } from '../../core/wheel'
import { TeamBadge } from '../screen/Scenes'
import { togglePerk } from './wheelActions'

/** Startfordele: ét tryk giver holdet fordelen og viser den på skærmen. Et tryk mere tager den tilbage. */
export function PerksPicker() {
  const teams = useShow((s) => s.snapshot.teams)
  return (
    <div className="flex flex-col gap-3">
      {[...teams]
        .sort((a, b) => a.sort - b.sort)
        .map((t) => {
          const owned = powerupsOf(t)
          return (
            <div key={t.id} className="flex flex-col gap-2 rounded-xl border-l-8 bg-black/30 p-3" style={{ borderColor: t.color }}>
              <div className="flex items-center gap-3">
                <TeamBadge team={t} size={56} />
                <span className="min-w-0 text-lg font-extrabold break-words">{t.name}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {START_PERKS.map((k) => (
                  <button
                    key={k}
                    className={`btn tone c-purple min-h-18 min-w-0 flex-col gap-0 px-1 text-sm ${owned[k] > 0 ? 'solid' : ''}`}
                    aria-pressed={owned[k] > 0}
                    title={WHEEL_FIELDS[k].text}
                    onClick={() => togglePerk(t, k)}
                  >
                    <span className="text-2xl leading-tight">{WHEEL_FIELDS[k].icon}</span>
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
