import { Trash2 } from 'lucide-react'
import type { SavedResult } from '../../core/shows'

const date = new Intl.DateTimeFormat('da-DK', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Copenhagen' })

/** Én aften: holdene i rækkefølge med billede og point. */
export function ResultCard({ result, onDelete }: { result: SavedResult; onDelete?: () => void }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-black/30 p-3">
      <div className="flex items-center justify-between gap-2 text-sm text-white/60">
        {date.format(new Date(result.started_at))}
        {onDelete && (
          <button className="p-2" aria-label="Slet resultatet" onClick={onDelete}>
            <Trash2 size={16} />
          </button>
        )}
      </div>
      <ol className="flex flex-col gap-2">
        {result.teams.map((t, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="w-7 text-center text-lg">{t.rank === 1 ? '👑' : `${t.rank}.`}</span>
            {t.photo ? (
              <img src={t.photo} alt="" className="size-12 rounded-lg border-2 object-cover" style={{ borderColor: t.color }} />
            ) : (
              <span className="size-12 rounded-lg" style={{ background: t.color }} />
            )}
            <span className="min-w-0 grow truncate font-bold">{t.name}</span>
            <span className="font-black tabular-nums">{t.score} point</span>
          </li>
        ))}
      </ol>
    </div>
  )
}
