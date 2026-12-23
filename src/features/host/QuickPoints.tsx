import { Plus, Undo2 } from 'lucide-react'
import type { CSSProperties } from 'react'
import { lastUndoable } from '../../core/scores'
import { useShow } from '../../core/store'
import { isDoubled, powerupsOf } from '../../core/wheel'
import { undoMutation } from './score'
import { givePoints } from './wheelActions'

/** Point lige under spørgsmålet, så de er ved hånden uden at rulle, både på telefon og computer. */
export function QuickPoints() {
  const { teams, events, live } = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  if (teams.length === 0) return null
  return (
    <div className="mt-3 border-t border-white/10 pt-3">
      <div className="mb-2 flex items-center justify-between text-xs font-semibold tracking-widest text-white/50 uppercase">
        Giv point
        <button
          className="btn tone c-orange min-h-8 px-3 text-xs normal-case"
          disabled={!lastUndoable(events)}
          onClick={() => {
            const m = undoMutation(events)
            if (m) dispatch(m)
          }}
        >
          <Undo2 size={14} /> Fortryd
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        {[...teams]
          .sort((a, b) => a.sort - b.sort)
          .map((t) => (
            <button key={t.id} className="btn tone min-w-0" style={{ '--c': t.color } as CSSProperties} onClick={() => givePoints(t)}>
              <Plus size={16} className="shrink-0" />
              <b className="shrink-0">{live.defaultPoints * (isDoubled(powerupsOf(t), live) ? 2 : 1)}</b>
              <span className="truncate">{t.name}</span>
            </button>
          ))}
      </div>
    </div>
  )
}
