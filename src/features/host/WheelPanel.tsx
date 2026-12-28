import { Check, FerrisWheel, Hand, RotateCw, X } from 'lucide-react'
import { useEffect, useState } from 'react'
import { MIN_SPIN_MS } from '../../core/nextAction'
import { useShow } from '../../core/store'
import { ALL_FIELDS, enabledFields, nextSpinner, RESULT_MS, STOP_MS, WHEEL_FIELDS, WHEEL_NAME, wheelFields } from '../../core/wheel'
import {
  applyWheel, closeWheel, isTurning, passWheelTurn, pickWheelTeam, powerupsAllowed, spinTeam, spinWheel, stoppedHere, stopWheel, toggleField,
} from './wheelActions'

/**
 * Lykkehjulet og Taberhjulet: vælg hold, SPIN og STOP. Vises kun, mens hjulet er på skærmen,
 * men er altid monteret, så point også gives, hvis hjulet lukkes for tidligt.
 */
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

  // Lykkehjulet: når resultatet har stået lidt, går turen videre til det næste hold.
  const passTo = open && applied ? nextSpinner(wheel, teams)?.id : undefined
  useEffect(() => {
    if (!id || stoppedAt === null || !passTo) return
    const wait = stoppedAt + STOP_MS + RESULT_MS + (stoppedHere.has(id) ? 0 : 3000) - Date.now()
    const timer = setTimeout(() => passWheelTurn(id), Math.max(0, Math.min(wait, RESULT_MS + 3000)))
    return () => clearTimeout(timer)
  }, [id, stoppedAt, passTo])

  // STOP bliver aktiv, når hjulet er oppe i fart.
  const [readyId, setReadyId] = useState<string | null>(null)
  useEffect(() => {
    if (!id || stoppedAt !== null) return
    const timer = setTimeout(() => setReadyId(id), MIN_SPIN_MS + 50)
    return () => clearTimeout(timer)
  }, [id, stoppedAt])

  const team = teams.find((t) => t.id === wheel.teamId)
  const spinner = spinTeam(wheel, teams)
  const allSpun = wheel.mode === 'chance' && teams.length > 0 && !nextSpinner(wheel, teams)
  const result = spin?.applied && spin.result ? WHEEL_FIELDS[spin.result] : null
  const noPowerups = !powerupsAllowed(live)

  if (!open) return null
  return (
    <section className="card flex flex-col gap-2 border-yellow-400/50 p-3 sm:gap-3 sm:p-4" data-stage>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-extrabold">
          <FerrisWheel size={22} /> {WHEEL_NAME[wheel.mode]}et
        </h2>
        <button className="btn tone c-slate min-h-10 px-3 text-sm" onClick={closeWheel} title={`Genvej: ${wheel.mode === 'chance' ? 'H' : 'J'}`}>
          <X size={18} /> Luk hjulet
        </button>
      </div>

      {wheel.mode === 'lucky' && <p className="hidden text-sm text-white/70 sm:block">Hjælp til et hold, der er langt bagud. Der er kun gode ting på hjulet, og holdet med færrest point er valgt.</p>}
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
              {wheel.mode === 'chance' && wheel.spun?.includes(t.id) && <Check size={18} className="shrink-0" aria-label="Har spinnet" />}
            </button>
          ))}
      </div>

      {turning && stoppedAt === null ? (
        <button className="btn tone c-red solid min-h-24 text-3xl font-black" disabled={readyId !== id} onClick={stopWheel}>
          <Hand size={32} /> STOP
        </button>
      ) : (
        <button className="btn tone c-green solid min-h-24 text-3xl font-black" disabled={turning || !spinner || wheel.fields.length === 0} onClick={spinWheel}>
          <RotateCw size={32} /> {turning ? 'Bremser…' : allSpun && !spinner ? 'Alle har spinnet' : wheel.mode === 'buzzer' && result ? 'Holdet har spinnet' : spinner && spinner.id !== wheel.teamId ? `SPIN: ${spinner.name}` : 'SPIN'}
        </button>
      )}
      {!team && teams.length > 0 && <p className="text-sm text-white/60">Vælg det hold, der skal spille.</p>}
      {wheel.fields.length === 0 && <p className="text-sm text-yellow-300">Slå mindst ét felt til, der ikke er en power-up.</p>}
      {result && team && (
        <p className="rounded-xl bg-black/30 p-3 text-center text-lg font-bold">
          {result.icon} {team.name}: {result.name}
          {result.powerup && <span className="block text-sm font-normal text-white/60">Gemt på holdet. Tryk "Brug" ved holdets point, når de vil bruge den.</span>}
        </p>
      )}

      {wheel.mode === 'buzzer' ? (
        <p className="hidden text-sm text-white/60 sm:block">Præmien for den bedste buzzerlyd: ét spin. {noPowerups ? '' : 'Gratis gæt, '}1 point og Skål! er der to gange, 2 point én gang. Ingen minus.</p>
      ) : wheel.mode === 'chance' ? (
        <p className="hidden text-sm text-white/60 sm:block">
          Ét felt med Minus 1 og ét med Skål!, resten gevinst: {noPowerups ? '1 eller 2 point (runden tillader ikke power-ups).' : '1 point, 2 point og power-ups.'}
        </p>
      ) : (
        <LuckyFields />
      )}
    </section>
  )
}

/** Hvilke felter er på Taberhjulet? */
export function LuckyFields() {
  const live = useShow((s) => s.snapshot.live)
  const { wheel } = live
  const turning = isTurning(wheel)
  const noPowerups = !powerupsAllowed(live)
  const enabled = enabledFields(wheel.enabled)
  return (
    <details>
      <summary className="cursor-pointer text-sm text-white/60">
        Felter på Taberhjulet ({wheelFields('lucky', wheel.enabled, !noPowerups).length} af {ALL_FIELDS.length})
      </summary>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {ALL_FIELDS.map((f) => {
          const on = enabled.includes(f)
          return (
            <button
              key={f}
              className={`btn tone text-sm ${on ? 'c-green' : 'c-slate opacity-50'}`}
              aria-pressed={on}
              disabled={turning || (noPowerups && WHEEL_FIELDS[f].powerup) || (on && enabled.length === 1)}
              onClick={() => toggleField(f)}
            >
              {WHEEL_FIELDS[f].icon} {WHEEL_FIELDS[f].name}
            </button>
          )
        })}
      </div>
      {noPowerups && <p className="mt-2 text-sm text-white/50">Runden tillader ikke power-ups, så der er kun point på hjulet.</p>}
    </details>
  )
}
