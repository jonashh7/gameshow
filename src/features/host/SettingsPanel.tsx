import { Download, Minus, Plus, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useShow } from '../../core/store'
import { ConfirmDialog } from './ConfirmDialog'
import { clearUsedTiles } from './liveContent'
import { usePrepared } from './prepared'

export function SettingsPanel() {
  const snapshot = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const [restartOpen, setRestartOpen] = useState(false)
  const [keepTeams, setKeepTeams] = useState(true)
  const n = snapshot.live.defaultPoints

  return (
    <section className="card flex flex-col gap-3">
      <h2 className="text-lg font-extrabold">Indstillinger</h2>
      <label className="flex flex-col gap-1 text-sm text-white/60">
        Showets titel (venteskærmen)
        <input
          key={snapshot.title}
          className="rounded-lg bg-white/10 px-3 py-2 text-base text-white"
          defaultValue={snapshot.title}
          onBlur={(e) => {
            const title = e.target.value.trim()
            if (title && title !== snapshot.title) dispatch({ type: 'show.rename', title, subtitle: snapshot.subtitle })
          }}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm text-white/60">
        Undertitel
        <input
          key={snapshot.subtitle}
          className="rounded-lg bg-white/10 px-3 py-2 text-base text-white"
          defaultValue={snapshot.subtitle}
          onBlur={(e) => {
            const subtitle = e.target.value.trim()
            if (subtitle !== snapshot.subtitle) dispatch({ type: 'show.rename', title: snapshot.title, subtitle })
          }}
        />
      </label>
      <div className="flex items-center justify-between gap-3">
        <span>Standardpoint (+N-knappen)</span>
        <div className="flex items-center gap-2">
          <button className="btn tone c-slate w-12" disabled={n <= 1} onClick={() => dispatch({ type: 'live.set', patch: { defaultPoints: n - 1 } })}>
            <Minus size={16} />
          </button>
          <span className="w-8 text-center text-xl font-bold tabular-nums">{n}</span>
          <button className="btn tone c-slate w-12" onClick={() => dispatch({ type: 'live.set', patch: { defaultPoints: n + 1 } })}>
            <Plus size={16} />
          </button>
        </div>
      </div>

      <p className="text-sm text-white/50">
        Hold, point og hvad der er på skærmen gemmes automatisk. Lukker browseren, fortsætter showet, hvor det slap, når du åbner kontrolpanelet igen.
      </p>

      <div className="grid grid-cols-2 gap-2">
        <button className="btn tone c-blue" onClick={() => exportJson(snapshot)}>
          <Download size={18} /> Gem backup
        </button>
        <button className="btn tone c-red" onClick={() => setRestartOpen(true)}>
          <RotateCcw size={18} /> Genstart quiz
        </button>
      </div>

      {restartOpen && (
        <ConfirmDialog
          title="Genstart quizzen?"
          confirmLabel="Ja, genstart"
          onCancel={() => setRestartOpen(false)}
          onConfirm={() => {
            dispatch({ type: 'show.restart', keepTeams })
            clearUsedTiles()
            usePrepared.getState().select(null, null)
            setRestartOpen(false)
          }}
        >
          <p>
            Alle point og al historik slettes, brugte felter på kategoripladen bliver ledige, og skærmen går tilbage til venteskærmen (ikke live). Det kan <b>ikke</b> fortrydes.
          </p>
          <p className="text-sm text-white/60">Tip: Tryk "Gem backup" først, hvis du vil gemme stillingen.</p>
          <label className="flex items-center gap-2">
            <input type="checkbox" className="size-5 accent-pink-500" checked={keepTeams} onChange={(e) => setKeepTeams(e.target.checked)} />
            Behold holdene ({snapshot.teams.length})
          </label>
        </ConfirmDialog>
      )}
    </section>
  )
}

function exportJson(data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download = `gameshow-backup-${new Date().toISOString().slice(0, 16).replace(':', '')}.json`
  a.click()
  URL.revokeObjectURL(a.href)
}
