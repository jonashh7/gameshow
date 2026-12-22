import { FerrisWheel, Hand, RotateCw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useShow } from '../../core/store'
import { ALL_FIELDS, STOP_MS, WHEEL_FIELDS, WHEEL_NAME, wheelFields } from '../../core/wheel'
import {
  applyWheel, closeWheel, isTurning, MIN_SPIN_MS, openWheel, pickWheelTeam, powerupsAllowed, spinWheel, stoppedHere, stopWheel, toggleField,
} from './wheelActions'

/** Lykkehjulet og Chancehjulet: åbn et af dem når som helst, vælg hold, SPIN og STOP. Bagefter vender skærmen tilbage, hvor I slap. */
export function WheelPanel() {
  const { live, teams } = useShow((s) => s.snapshot)
  const { wheel } = live
  const { spin } = wheel
  const open = live.isLive && live.scene === 'wheel'
  const turning = isTurning(wheel)

  // Point og power-ups gives, når hjulet står stille. Enheden, der trykkede STOP, gør det.
  // Er den lukket ned imens, tager en anden åben enhed over et par sekunder senere.
  const id = spin?.id
  const stoppedAt = spin?.stoppedAt ?? null
  const applied = spin?.applied
  useEffect(() => {
    if (!id || stoppedAt === null || applied) return
    const wait = stoppedAt + STOP_MS + (stoppedHere.has(id) ? 900 : 4000) - Date.now()
    const timer = setTimeout(() => applyWheel(id), Math.max(0, Math.min(wait, STOP_MS + 4000)))
    return () => clearTimeout(timer)
  }, [id, stoppedAt, applied])

  // STOP bliver aktiv, når hjulet er oppe i fart.
  const [readyId, setReadyId] = useState<string | null>(null)
  useEffect(() => {
    if (!id || stoppedAt !== null) return
    const timer = setTimeout(() => setReadyId(id), MIN_SPIN_MS + 50)
    return () => clearTimeout(timer)
  }, [id, stoppedAt])

  const team = teams.find((t) => t.id === wheel.teamId)
  const result = spin?.applied && spin.result ? WHEEL_FIELDS[spin.result] : null
  const noPowerups = !powerupsAllowed(live)

  return (
    <section className={`card flex flex-col gap-3 ${open ? 'border-yellow-400/50' : ''}`}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <FerrisWheel size={22} /> {open ? `${WHEEL_NAME[wheel.mode]}et` : 'Hjul'}
        </h2>
        {open ? (
          <button className="btn tone c-slate" onClick={closeWheel} title="Genvej: H">
            <X size={18} /> Luk hjulet
          </button>
        ) : (
          <div className="flex flex-wrap justify-end gap-2">
            <button className="btn tone c-yellow" disabled={!live.isLive} onClick={() => openWheel('lucky')} title="Genvej: H">
              Lykkehjul
            </button>
            <button className="btn tone c-pink" disabled={!live.isLive} onClick={() => openWheel('chance')} title="Genvej: C">
              Chancehjul
            </button>
          </div>
        )}
      </div>

      {open && (
        <>
          {teams.length === 0 && <p className="text-white/60">Tilføj et hold først.</p>}
          <div className="flex flex-wrap gap-2" role="group" aria-label="Hvilket hold spiller?">
            {[...teams]
              .sort((a, b) => a.sort - b.sort)
              .map((t) => (
                <button
                  key={t.id}
                  className={`btn min-w-0 flex-1 border-2 ${t.id === wheel.teamId ? 'text-black' : 'bg-black/30'}`}
                  style={{ borderColor: t.color, background: t.id === wheel.teamId ? t.color : undefined }}
                  aria-pressed={t.id === wheel.teamId}
                  disabled={turning}
                  onClick={() => pickWheelTeam(t.id)}
                >
                  <span className="truncate">{t.name}</span>
                </button>
              ))}
          </div>

          {turning && stoppedAt === null ? (
            <button className="btn tone c-red solid min-h-24 text-3xl font-black" disabled={readyId !== id} onClick={stopWheel}>
              <Hand size={32} /> STOP
            </button>
          ) : (
            <button className="btn tone c-green solid min-h-24 text-3xl font-black" disabled={turning || !team || wheel.fields.length === 0} onClick={spinWheel}>
              <RotateCw size={32} /> {turning ? 'Bremser…' : 'SPIN'}
            </button>
          )}
          {!team && teams.length > 0 && <p className="text-sm text-white/60">Vælg det hold, der skal spille.</p>}
          {wheel.fields.length === 0 && <p className="text-sm text-yellow-300">Slå mindst ét felt til, der ikke er en power-up.</p>}
          {result && team && (
            <p className="rounded-xl bg-black/30 p-3 text-center text-lg font-bold">
              {result.icon} {team.name}: {result.name}
              {result.powerup && <span className="block text-sm font-normal text-white/60">Gemt på holdet. Tryk "Brug" under Hold og point, når de vil bruge den.</span>}
            </p>
          )}
        </>
      )}

      {open && wheel.mode === 'chance' ? (
        <p className="text-sm text-white/60">
          50 % Minus 1 og 50 % gevinst: {noPowerups ? '1 eller 2 point (runden tillader ikke power-ups).' : '1 point, 2 point eller en power-up.'}
        </p>
      ) : (
        <details>
          <summary className="cursor-pointer text-sm text-white/60">
            Felter på Lykkehjulet ({wheelFields('lucky', wheel.enabled, !noPowerups).length} af {ALL_FIELDS.length})
          </summary>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {ALL_FIELDS.map((f) => {
              const on = wheel.enabled.includes(f)
              const blocked = noPowerups && WHEEL_FIELDS[f].powerup
              return (
                <button
                  key={f}
                  className={`btn tone text-sm ${on ? 'c-green' : 'c-slate opacity-50'}`}
                  aria-pressed={on}
                  disabled={turning || blocked || (on && wheel.enabled.length === 1)}
                  onClick={() => toggleField(f)}
                >
                  {WHEEL_FIELDS[f].icon} {WHEEL_FIELDS[f].name}
                </button>
              )
            })}
          </div>
          {noPowerups && <p className="mt-2 text-sm text-white/50">Runden tillader ikke power-ups, så Double Up og Second Chance er ikke på hjulet.</p>}
        </details>
      )}
    </section>
  )
}
