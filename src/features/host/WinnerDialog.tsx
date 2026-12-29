import { standings } from '../../core/scores'
import { useShow } from '../../core/store'
import { ConfirmDialog } from './ConfirmDialog'

/** Pop-uppen viser stillingen, så hosten kan tjekke point, før vinderen afsløres. */
export function WinnerDialog({ onCancel, onConfirm }: { onCancel: () => void; onConfirm: () => void }) {
  const { teams, events } = useShow((s) => s.snapshot)
  const rows = standings(teams, events)
  const winners = rows.filter((r) => r.rank === 1)
  return (
    <ConfirmDialog title="Klar til at kåre vinderen?" confirmLabel="Ja, kør!" onCancel={onCancel} onConfirm={onConfirm}>
      <ul className="flex flex-col gap-1">
        {rows.map((r) => (
          <li key={r.team.id} className="flex justify-between gap-3">
            <span className="min-w-0 truncate">
              {r.rank}. {r.team.name}
            </span>
            <b className="shrink-0">{r.score} point</b>
          </li>
        ))}
      </ul>
      <p className="text-sm text-white/60">
        {winners.length > 1 ? 'Det står lige. Skærmen viser uafgjort, så tryk Annullér og derefter Omkamp, hvis I vil have én vinder.' : 'Tjek, at alle point er givet. Vinderen bliver afsløret på skærmen.'}
      </p>
    </ConfirmDialog>
  )
}
