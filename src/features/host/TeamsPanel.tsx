import { ImageOff, Pencil, Plus, QrCode, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { newId, nextColor, TEAM_COLORS } from '../../core/ids'
import { scoresByTeam } from '../../core/scores'
import { useShow } from '../../core/store'
import { questionOnScreen } from '../../core/feedback'
import { isDoubled, isShielded, powerupsOf } from '../../core/wheel'
import { canSignUp, MAX_TEAMS, type Team } from '../../core/types'
import { PowerupRow } from './PowerupRow'
import { scoreMutation } from './score'
import { givePoints, wrongAnswer } from './wheelActions'

/** Holdene. Under showet kun navn, point og knapperne til at give dem, så det fylder så lidt som muligt. */
export function TeamsPanel() {
  const { teams, events, live } = useShow((s) => s.snapshot)
  const dispatch = useShow((s) => s.dispatch)
  const scores = scoresByTeam(teams, events)
  const n = live.defaultPoints
  const penalty = questionOnScreen(live)?.penalty
  const max = live.isLive && live.content?.kind === 'question' ? live.content.maxPoints : undefined

  return (
    <section className={live.isLive ? 'flex flex-col gap-2' : 'card flex flex-col gap-2 p-3'}>
      {!live.isLive && (
        <>
          <h2 className="font-extrabold">Hold</h2>
          <SignupSwitch />
        </>
      )}

      {teams.length === 0 && <p className="text-white/60">Ingen hold endnu.</p>}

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
              penalty={penalty}
              shielded={isShielded(powerupsOf(t), live)}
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

function TeamRow({ team, score, n, max, penalty, shielded, doubled, onDelta }: { team: Team; score: number; n: number; max?: number; penalty?: number; shielded: boolean; doubled: boolean; onDelta: (d: number) => void }) {
  const dispatch = useShow((s) => s.dispatch)
  const [editing, setEditing] = useState(false)
  const [exact, setExact] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  // Ét tryk på hver mulighed: 1, 2 eller 3 point, hvor hosten selv vurderer, ellers 1 og spørgsmålets point.
  const gives = max ? Array.from({ length: max }, (_, i) => i + 1) : doubled || n === 1 ? [n] : [1, n]

  return (
    <div className={`min-w-0 rounded-xl border-l-8 bg-white/5 p-1.5 sm:p-2.5 ${editing ? 'col-span-2' : ''}`} style={{ borderColor: team.color }} data-editing={editing || undefined}>
      <div className="flex items-center gap-2 sm:gap-3">
        {team.photoUrl && <img src={team.photoUrl} alt="" className="hidden size-11 shrink-0 rounded-lg object-cover sm:block" />}
        <button className="min-h-8 min-w-0 flex-1 text-left font-bold sm:text-lg" aria-expanded={editing} onClick={() => setEditing((e) => !e)}>
          <span className="line-clamp-2 text-sm leading-tight break-words sm:text-lg">
            {team.name} <Pencil size={12} className="inline text-white/40" />
          </span>
        </button>
        <div className="shrink-0 text-right text-3xl leading-none font-black tabular-nums sm:text-4xl">{score}</div>
      </div>

      <div className="mt-1 flex gap-1.5 sm:mt-1.5 sm:gap-2">
        {/* Koster et forkert svar point, giver knappen både kryds på skærmen og minus. */}
        <button
          className={`btn tone c-red ${penalty ? 'solid font-black' : ''} min-h-11 w-9 shrink-0 px-0 text-base sm:min-h-12 sm:w-14 sm:text-lg`}
          aria-label={penalty ? `Forkert svar fra ${team.name}: ${shielded ? 'koster ikke noget' : `minus ${penalty}`}` : 'Træk 1 point fra'}
          onClick={() => (penalty ? wrongAnswer(team) : onDelta(-1))}
        >
          {penalty && shielded ? '🛟' : `−${penalty ?? 1}`}
        </button>
        {gives.map((points) => (
          <button
            key={points}
            className={`btn tone ${doubled ? 'c-yellow' : 'c-green'} ${max || points === n ? 'solid' : ''} min-h-11 min-w-0 flex-1 px-0 text-xl whitespace-nowrap sm:min-h-12`}
            onClick={() => (doubled || max ? givePoints(team, points) : onDelta(points))}
          >
            +{doubled ? points * 2 : points}
          </button>
        ))}
      </div>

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

