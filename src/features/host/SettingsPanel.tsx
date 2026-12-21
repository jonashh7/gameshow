import { useState } from 'react'
import { useShow } from '../../core/store'

export function SettingsPanel() {
  const snapshot = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const [confirmReset, setConfirmReset] = useState(false)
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
          <button className="btn btn-ghost w-12" disabled={n <= 1} onClick={() => dispatch({ type: 'live.set', patch: { defaultPoints: n - 1 } })}>
            −
          </button>
          <span className="w-8 text-center text-xl font-bold tabular-nums">{n}</span>
          <button className="btn btn-ghost w-12" onClick={() => dispatch({ type: 'live.set', patch: { defaultPoints: n + 1 } })}>
            +
          </button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn btn-ghost" onClick={() => exportJson(snapshot)}>
          Gem backup (JSON)
        </button>
        <button
          className={`btn ${confirmReset ? 'btn-danger' : 'btn-ghost'}`}
          disabled={snapshot.events.length === 0}
          onClick={() => {
            if (confirmReset) {
              dispatch({ type: 'score.reset' })
              setConfirmReset(false)
            } else {
              setConfirmReset(true)
              setTimeout(() => setConfirmReset(false), 3000)
            }
          }}
        >
          {confirmReset ? 'Tryk igen: nulstil ALLE point' : 'Nulstil point (efter øvning)'}
        </button>
      </div>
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
