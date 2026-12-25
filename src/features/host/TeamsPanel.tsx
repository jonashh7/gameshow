import { ImageOff, LifeBuoy, Pencil, Plus, QrCode, Trash2, Undo2 } from 'lucide-react'
import { useState } from 'react'
import { newId, nextColor, TEAM_COLORS } from '../../core/ids'
import { lastUndoable, scoresByTeam } from '../../core/scores'
import { useShow } from '../../core/store'
import { isDoubled, powerupsOf } from '../../core/wheel'
import { canSignUp, MAX_TEAMS, type Team } from '../../core/types'
import { PowerupRow } from './PowerupRow'
import { fmt, scoreMutation, undoMutation } from './score'
import { givePoints, openWheel } from './wheelActions'

/** Så mange point bagud, før Taberhjulet bliver tilbudt. */
const FAR_BEHIND = 3

export function TeamsPanel() {
  const { teams, events, live } = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const scores = scoresByTeam(teams, events)
  const undoable = lastUndoable(events)
  const undoTeam = undoable && teams.find((t) => t.id === undoable.teamId)
  const n = live.defaultPoints
  const max = live.isLive && live.content?.kind === 'question' ? live.content.maxPoints : undefined
  // Taberhjulet kommer først frem, når et hold er kommet langt bagud.
  const totals = teams.map((t) => scores.get(t.id) ?? 0)
  const behind = live.isLive && live.scene !== 'wheel' && live.scene !== 'winner' && Math.max(...totals) - Math.min(...totals) >= FAR_BEHIND

  return (
    <section className="card flex flex-col gap-2 p-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="shrink-0 font-extrabold">{live.isLive ? 'Giv point' : 'Hold'}</h2>
        {behind && (
          <button className="btn tone c-yellow ml-auto min-h-9 px-3 text-xs" onClick={() => openWheel('lucky')} title="Genvej: J">
            <LifeBuoy size={16} className="shrink-0" /> Taberhjul
          </button>
        )}
        <button
          className="btn tone c-orange min-h-9 min-w-0 px-3 text-xs"
          disabled={!undoable}
          onClick={() => {
            const m = undoMutation(events)
            if (m) dispatch(m)
          }}
          title="Genvej: Ctrl+Z"
        >
          <Undo2 size={16} className="shrink-0" />
          <span className="truncate">Fortryd{undoable && undoTeam ? ` ${fmt(undoable.delta)} ${undoTeam.name}` : ''}</span>
        </button>
      </div>

      {!live.isLive && <SignupSwitch />}

      {teams.length === 0 && <p className="text-white/60">Ingen hold endnu.</p>}

      {max && <p className="text-sm text-white/60">1 point for det, du tænkte på. Op til {max}, hvis de kan fortælle meget om det.</p>}

      <div className="grid grid-cols-2 items-start gap-2">
        {[...teams]
          .sort((a, b) => a.sort - b.sort)
          .map((t) => (
            <TeamRow
              key={t.id}
              team={t}
              score={scores.get(t.id) ?? 0}
              n={n}
              max={max}
              doubled={isDoubled(powerupsOf(t), live)}
              onDelta={(d) => dispatch(scoreMutation(t.id, d))}
            />
          ))}
      </div>

      {(!live.isLive || teams.length === 0) && <AddTeam />}
    </section>
  )
}

/** Åbn og luk for, at gæsterne selv opretter hold med QR-koden på venteskærmen. */
function SignupSwitch() {
  const live = useShow((s) => s.snapshot.live)
  const full = useShow((s) => s.snapshot.teams.length >= MAX_TEAMS)
  const dispatch = useShow((s) => s.dispatch)
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl bg-black/30 p-3 text-sm">
      <span className="flex items-center gap-2 text-white/70">
        <QrCode size={20} className="shrink-0" />
        {live.isLive
          ? 'QR-tilmelding er lukket, mens showet er live.'
          : !live.signupOpen
            ? 'QR-tilmelding er lukket.'
            : full
              ? 'Der er ikke plads til flere hold.'
              : 'Gæsterne kan oprette hold med QR-koden på venteskærmen.'}
      </span>
      {!live.isLive && (
        <button
          className={`btn tone shrink-0 ${canSignUp(live) ? 'c-red' : 'c-green'}`}
          onClick={() => dispatch({ type: 'live.set', patch: { signupOpen: !live.signupOpen } })}
        >
          {live.signupOpen ? 'Luk' : 'Åbn'}
        </button>
      )}
    </div>
  )
}

function TeamRow({ team, score, n, max, doubled, onDelta }: { team: Team; score: number; n: number; max?: number; doubled: boolean; onDelta: (d: number) => void }) {
  const dispatch = useShow((s) => s.dispatch)
  const [editing, setEditing] = useState(false)
  const [exact, setExact] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className={`min-w-0 rounded-xl border-l-8 bg-black/30 p-2.5 ${editing ? 'col-span-2' : ''}`} style={{ borderColor: team.color }}>
      <div className="flex items-center gap-2 sm:gap-3">
        {team.photoUrl && <img src={team.photoUrl} alt="" className="hidden size-11 shrink-0 rounded-lg object-cover sm:block" />}
        <button className="min-w-0 flex-1 truncate text-left font-bold sm:text-lg" onClick={() => setEditing((e) => !e)}>
          {team.name} <Pencil size={14} className="inline text-white/40" />
        </button>
        <div className="shrink-0 text-right text-3xl sm:text-4xl font-black tabular-nums">{score}</div>
      </div>

      {max ? (
        // Ét tryk giver 1, 2 eller 3 point. På telefon ligger minus nedenunder, så knapperne er store nok.
        <div className="mt-2 flex flex-wrap gap-2 sm:flex-nowrap">
          <button className="btn tone c-red order-last min-h-9 w-full px-0 text-lg sm:order-none sm:min-h-12 sm:w-1/5" onClick={() => onDelta(-1)}>
            −1
          </button>
          {Array.from({ length: max }, (_, i) => (i + 1) * (doubled ? 2 : 1)).map((points, i) => (
            <button key={i} className={`btn tone ${doubled ? 'c-yellow' : 'c-green'} solid min-h-14 min-w-0 flex-1 px-0 text-xl sm:min-h-12`} onClick={() => givePoints(team, i + 1)}>
              +{points}
            </button>
          ))}
        </div>
      ) : (
        <div className="mt-2 grid grid-cols-4 gap-2">
          <button className="btn tone c-red px-0 text-lg" onClick={() => onDelta(-1)}>
            −1
          </button>
          {doubled ? (
            <button
              className="btn tone c-yellow solid col-span-3 px-1 text-lg whitespace-nowrap"
              onClick={() => givePoints(team)}
            >
              +{n * 2} dobbelt
            </button>
          ) : n === 1 ? (
            <button className="btn tone c-green solid col-span-3 text-xl" onClick={() => onDelta(1)}>
              +1
            </button>
          ) : (
            <>
              <button className="btn tone c-green px-0 text-lg" onClick={() => onDelta(1)}>
                +1
              </button>
              <button className="btn tone c-green solid col-span-2 px-0 text-xl" onClick={() => onDelta(n)}>
                +{n}
              </button>
            </>
          )}
        </div>
      )}

      <PowerupRow team={team} doubled={doubled} editing={editing} />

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
            <button className="btn tone c-blue flex-1">Sæt point</button>
          </form>
          {team.photoUrl && (
            <button className="btn tone c-orange" onClick={() => dispatch({ type: 'team.update', id: team.id, patch: { photoUrl: null } })}>
              <ImageOff size={16} /> Fjern billede
            </button>
          )}
          <button
            className={`btn tone c-red ${confirmDelete ? 'is-on' : ''}`}
            onClick={() => {
              if (confirmDelete) dispatch({ type: 'team.remove', id: team.id })
              else {
                setConfirmDelete(true)
                setTimeout(() => setConfirmDelete(false), 3000)
              }
            }}
          >
            <Trash2 size={16} />
            {confirmDelete ? 'Tryk igen for at slette holdet og dets point' : 'Slet hold'}
          </button>
        </div>
      )}
    </div>
  )
}

export function AddTeam() {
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
      <button className="btn tone c-cyan">
        <Plus size={18} /> Tilføj hold
      </button>
    </form>
  )
}

