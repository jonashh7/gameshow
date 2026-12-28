import { useContent } from '../../core/contentStore'
import { questionOnScreen, WRONG_REASON } from '../../core/feedback'
import { mapAt, markWrong, routeNow } from './liveContent'
import { newId } from '../../core/ids'
import { MIN_SPIN_MS } from '../../core/nextAction'
import { useShow } from '../../core/store'
import type { LiveState, Mutation, Team } from '../../core/types'
import {
  drawResult, enabledFields, givePowerup, isDoubled, isShielded, nextSpinner, powerupsOf, spendPowerup, WHEEL_FIELDS, WHEEL_NAME, wheelFields, type PowerupKind, type Powerups, type WheelField, type WheelMode, type WheelState,
} from '../../core/wheel'
import { isInterruption } from '../../core/varCheck'
import { standings } from '../../core/scores'
import { scoreMutation } from './score'

/** Handlinger for hjulene og holdenes power-ups. */

const state = () => useShow.getState().snapshot
const dispatch = (m: Mutation) => useShow.getState().dispatch(m)
const setWheel = (patch: Partial<WheelState>, live: Partial<LiveState> = {}) =>
  dispatch({ type: 'live.set', patch: { ...live, wheel: { ...state().live.wheel, ...patch } } })

/** Må power-ups bruges i den runde, der er live? */
export function powerupsAllowed(live: LiveState = state().live): boolean {
  const roundId = live.content?.roundId
  return useContent.getState().content.rounds.find((r) => r.id === roundId)?.powerupsAllowed ?? true
}

export const isTurning = (w: WheelState) => w.spin !== null && !w.spin.applied

/** `winner` er holdet, der har vundet sit spin. Ellers vælges holdet ud fra stillingen eller turen. */
export function openWheel(mode: WheelMode, winner?: string) {
  const { live, teams } = state()
  if (!live.isLive || live.scene === 'wheel') return
  const c = live.content
  const turn = c?.kind === 'board' || c?.kind === 'question' ? c.turn : null
  // Taberhjulet er til holdet, der er bagud. Lykkehjulet begynder med holdet, der har turen.
  const last = standings(teams, state().events).at(-1)
  const teamId = winner ?? (mode === 'lucky' ? (last?.team.id ?? null) : (turn ?? [...teams].sort((a, b) => a.sort - b.sort)[0]?.id ?? null))
  const interrupted = isInterruption(live.scene)
  // Blev skjult midt i et spin: vis det igen. Et vundet spin får altid sit eget hjul.
  const unfinished = isTurning(live.wheel) && (mode !== 'buzzer' || live.wheel.mode === 'buzzer')
  // Lykkehjulet har sit eget felt på spillepladen.
  const onRoute: Partial<LiveState> = mode === 'chance' && routeNow()[live.progress + 1]?.art === 'chance' ? { progress: live.progress + 1 } : {}
  // Er musikken i gang, så sæt den på pause: skærmen skifter væk fra spørgsmålet.
  // Kom vi fra spillepladen, er rejsen slut, så den ikke spiller igen, når hjulet lukkes.
  const content =
    c?.kind === 'question' && c.mediaPlaying ? { ...c, mediaPlaying: false } : c?.kind === 'map' ? mapAt(onRoute.progress ?? live.progress) : c?.kind === 'wheel-intro' ? c.task : c
  setWheel(
    {
      returnTo: interrupted ? (live.resumeScene ?? 'scoreboard') : live.scene === 'intro' || live.scene === 'waiting' ? 'scoreboard' : live.scene,
      ...(unfinished ? {} : { mode, fields: wheelFields(mode, live.wheel.enabled, powerupsAllowed(live)), teamId, spin: null, spun: [] }),
    },
    { scene: 'wheel', resumeScene: null, content, ...onRoute },
  )
}

export function closeWheel() {
  const { live } = state()
  dispatch({ type: 'live.set', patch: { scene: live.wheel.returnTo, resumeScene: null } })
}

export function toggleField(f: WheelField) {
  const w = state().live.wheel
  if (isTurning(w)) return
  const on = enabledFields(w.enabled)
  const enabled = on.includes(f) ? on.filter((x) => x !== f) : [...on, f]
  if (enabled.length === 0) return // mindst ét felt
  setWheel({ enabled, fields: wheelFields(w.mode, enabled, powerupsAllowed()), spin: null })
}

export function pickWheelTeam(teamId: string) {
  if (!isTurning(state().live.wheel)) setWheel({ teamId, spin: null })
}

/** Giver turen videre på Lykkehjulet, når resultatet af spinnet har stået lidt. */
export function passWheelTurn(spinId: string) {
  const { live, teams } = state()
  const next = nextSpinner(live.wheel, teams)
  if (live.scene === 'wheel' && live.wheel.spin?.id === spinId && next) pickWheelTeam(next.id)
}

/** Holdet, SPIN gælder for: det valgte, eller det næste, hvis det valgte lige har fået sit spin på Lykkehjulet. */
export function spinTeam(w: WheelState, teams: Team[]): Team | undefined {
  if (w.mode === 'chance' && w.spin?.applied) return nextSpinner(w, teams)
  if (w.mode === 'buzzer' && w.spin?.applied) return undefined // der er kun vundet ét spin
  return teams.find((t) => t.id === w.teamId)
}

export function spinWheel() {
  const { live, teams } = state()
  const w = live.wheel
  const team = spinTeam(w, teams)
  if (live.scene !== 'wheel' || isTurning(w) || w.fields.length === 0 || !team) return
  setWheel({ teamId: team.id, spin: { id: newId(), startedAt: Date.now(), stoppedAt: null, result: null, slot: 0, frac: 0.5, applied: false } })
}

/** Spins, der blev stoppet på denne enhed. Den giver point; andre enheder er kun reserve. */
export const stoppedHere = new Set<string>()

export function stopWheel() {
  const w = state().live.wheel
  if (!w.spin || w.spin.stoppedAt !== null || Date.now() - w.spin.startedAt < MIN_SPIN_MS) return
  stoppedHere.add(w.spin.id)
  setWheel({ spin: { ...w.spin, ...drawResult(w.fields), stoppedAt: Date.now() } })
}

/** Giver holdet det, hjulet landede på. Kaldes, når hjulet står stille. */
export function applyWheel(spinId: string) {
  const { live, teams } = state()
  const { spin, teamId } = live.wheel
  if (!spin || spin.id !== spinId || spin.applied || !spin.result) return
  const field = WHEEL_FIELDS[spin.result]
  const team = teams.find((t) => t.id === teamId)
  setWheel({ spin: { ...spin, applied: true }, spun: [...(live.wheel.spun ?? []), ...(teamId ? [teamId] : [])] })
  if (!team) return
  if (field.points !== 0)
    dispatch({
      type: 'score.add',
      event: { id: spin.id, teamId: team.id, delta: field.points, reason: WHEEL_NAME[live.wheel.mode], undoOf: null, createdAt: new Date().toISOString() },
    })
  if (field.powerup) savePowerups(team, givePowerup(powerupsOf(team), spin.result as PowerupKind))
}

// ---------- Power-ups ----------

const savePowerups = (team: Team, powerups: Powerups) => dispatch({ type: 'team.update', id: team.id, patch: { powerups } })

export const adjustPowerup = (team: Team, kind: PowerupKind, n: number) => savePowerups(team, givePowerup(powerupsOf(team), kind, n))

/** Startfordel: giv den, eller tag den tilbage, hvis holdet har den. */
export const togglePerk = (team: Team, kind: PowerupKind) => adjustPowerup(team, kind, -powerupsOf(team)[kind] || 1)

export function activatePowerup(team: Team, kind: PowerupKind) {
  savePowerups(team, spendPowerup(powerupsOf(team), kind, state().live, newId()))
}

/** Tager Double Up ud af spil. `refund`: holdet får den tilbage. */
export function disarmDouble(team: Team, refund: boolean) {
  const p = { ...powerupsOf(team), armed: null }
  savePowerups(team, refund ? givePowerup(p, 'double') : p)
}

/** En Double Up eller et Gratis gæt brugt mellem to spørgsmål gælder det spørgsmål, der nu vises. */
export function bindPowerups(questionId: string) {
  for (const t of state().teams) {
    const p = powerupsOf(t)
    if (p.armed === 'next' || p.shield === 'next')
      savePowerups(t, { ...p, armed: p.armed === 'next' ? questionId : p.armed, shield: p.shield === 'next' ? questionId : p.shield })
  }
}

/** Holdet svarede forkert: rødt kryds på skærmen og minuspoint, medmindre holdet har brugt et Gratis gæt. */
export function wrongAnswer(team: Team) {
  const { live } = state()
  const q = questionOnScreen(live)
  if (!q?.penalty) return
  const p = powerupsOf(team)
  markWrong()
  if (isShielded(p, live)) savePowerups(team, { ...p, shield: null })
  // Krydset har sin egen lyd. Er svaret afsløret, kommer der intet kryds, og så skal pointene selv kunne høres.
  else dispatch(scoreMutation(team.id, -q.penalty, q.answer === null ? WRONG_REASON : ''))
}

/** Holdet svarede rigtigt: giv spørgsmålets point (eller dem, hosten vælger), dobbelt hvis en Double Up er i spil. */
export function givePoints(team: Team, points = state().live.defaultPoints) {
  const { live } = state()
  if (isDoubled(powerupsOf(team), live)) {
    dispatch(scoreMutation(team.id, points * 2, 'Double Up'))
    disarmDouble(team, false)
  } else dispatch(scoreMutation(team.id, points))
}
