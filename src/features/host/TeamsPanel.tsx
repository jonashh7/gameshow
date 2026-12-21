import { useState } from 'react'
import { newId, nextColor, TEAM_COLORS } from '../../core/ids'
import { lastUndoable, scoresByTeam } from '../../core/scores'
import { useShow } from '../../core/store'
import type { Team } from '../../core/types'
import { fmt, scoreMutation, undoMutation } from './score'

export function TeamsPanel() {
  const { teams, events, live } = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const scores = scoresByTeam(teams, events)
  const undoable = lastUndoable(events)
  const undoTeam = undoable && teams.find((t) => t.id === undoable.teamId)
  const n = live.defaultPoints

  return (
    <section className="card flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-lg font-extrabold">Hold og point</h2>
        <button
          className="btn btn-ghost"
          disabled={!undoable}
          onClick={() => {
            const m = undoMutation(events)
            if (m) dispatch(m)
          }}
          title="Genvej: Ctrl+Z"
        >
          ↶ Fortryd{undoable && undoTeam ? `: ${undoTeam.name} ${fmt(undoable.delta)}` : ''}
        </button>
      </div>

      {teams.length === 0 && <p className="text-white/60">Ingen hold endnu. Tilføj dem nedenfor.</p>}

      {[...teams]
        .sort((a, b) => a.sort - b.sort)
        .map((t) => (
          <TeamRow
            key={t.id}
            team={t}
            score={scores.get(t.id) ?? 0}
            n={n}
            onDelta={(d) => dispatch(scoreMutation(t.id, d))}
          />
        ))}

      <AddTeam />
    </section>
  )
}

function TeamRow({ team, score, n, onDelta }: { team: Team; score: number; n: number; onDelta: (d: number) => void }) {
  const dispatch = useShow((s) => s.dispatch)
  const [editing, setEditing] = useState(false)
  const [exact, setExact] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className="rounded-xl border-l-8 bg-black/30 p-3" style={{ borderColor: team.color }}>
      <div className="flex items-center gap-3">
        <button className="min-w-0 flex-1 truncate text-left text-lg font-bold" onClick={() => setEditing((e) => !e)}>
          {team.name} <span className="text-sm font-normal text-white/40">✎</span>
        </button>
        <div className="w-16 text-right text-4xl font-black tabular-nums">{score}</div>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-2">
        <button className="btn btn-ghost text-lg" onClick={() => onDelta(-1)}>
          −1
        </button>
        {n === 1 ? (
          <button className="btn btn-pink col-span-3 text-lg" onClick={() => onDelta(1)}>
            +1
          </button>
        ) : (
          <>
            <button className="btn btn-ghost text-lg" onClick={() => onDelta(1)}>
              +1
            </button>
            <button className="btn btn-pink col-span-2 text-lg" onClick={() => onDelta(n)}>
              +{n}
            </button>
          </>
        )}
      </div>

      {editing && (
        <div className="mt-3 flex flex-col gap-3 border-t border-white/10 pt-3">
          <label className="flex flex-col gap-1 text-sm text-white/60">
            Holdnavn
            <input
              className="rounded-lg bg-white/10 px-3 py-2 text-base text-white"
              defaultValue={team.name}
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name && name !== team.name) dispatch({ type: 'team.update', id: team.id, patch: { name } })
              }}
            />
          </label>
          <div className="flex flex-wrap gap-2">
            {TEAM_COLORS.map((c) => (
              <button
                key={c}
                aria-label={`Farve ${c}`}
                className={`size-9 rounded-full ${c === team.color ? 'ring-4 ring-white' : ''}`}
                style={{ background: c }}
                onClick={() => dispatch({ type: 'team.update', id: team.id, patch: { color: c } })}
              />
            ))}
          </div>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const target = Number(exact)
              if (Number.isFinite(target) && exact.trim() !== '' && target !== score) onDelta(Math.round(target) - score)
              setExact('')
            }}
          >
            <input
              className="w-28 rounded-lg bg-white/10 px-3 py-2"
              inputMode="numeric"
              placeholder={String(score)}
              value={exact}
              onChange={(e) => setExact(e.target.value.replace(/[^\d-]/g, ''))}
            />
            <button className="btn btn-ghost flex-1">Sæt point</button>
          </form>
          <button
            className={`btn ${confirmDelete ? 'btn-danger' : 'btn-ghost'}`}
            onClick={() => {
              if (confirmDelete) dispatch({ type: 'team.remove', id: team.id })
              else {
                setConfirmDelete(true)
                setTimeout(() => setConfirmDelete(false), 3000)
              }
            }}
          >
            {confirmDelete ? 'Tryk igen for at slette holdet og dets point' : 'Slet hold'}
          </button>
        </div>
      )}
    </div>
  )
}

function AddTeam() {
  const teams = useShow((s) => s.snapshot.teams)
  const dispatch = useShow((s) => s.dispatch)
  const [name, setName] = useState('')
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        const n = name.trim()
        if (!n) return
        dispatch({
          type: 'team.add',
          team: {
            id: newId(),
            name: n,
            color: nextColor(teams.map((t) => t.color)),
            photoUrl: null,
            sort: Math.max(0, ...teams.map((t) => t.sort + 1)),
          },
        })
        setName('')
      }}
    >
      <input
        className="min-w-0 flex-1 rounded-xl bg-white/10 px-4 py-3"
        placeholder="Nyt holdnavn"
        maxLength={60}
        value={name}
        onChange={(e) => setName(e.target.value)}
      />
      <button className="btn btn-ghost">Tilføj hold</button>
    </form>
  )
}

