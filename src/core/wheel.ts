import type { LiveState, Scene, Team } from './types'

/** Hjulene. Ren logik, delt af kontrolpanel, skærm og tests. */

/** Hvert felt på hjulene har sin egen farve, så to naboer aldrig ligner hinanden. */
export const WHEEL_FIELDS = {
  // Double Up er taget af hjulene, fordi den er svær at styre. Et hold, der allerede har én, kan stadig bruge den.
  double: { icon: '🃏', name: 'Double Up', text: 'Dobbelt point på ét valgfrit spørgsmål', color: '#ffe14d', powerup: true, points: 0 },
  second: { icon: '🔄', name: 'Et forsøg mere', text: 'Svar igen efter et forkert svar', color: '#00f0ff', powerup: true, points: 0 },
  time: { icon: '⏱️', name: 'Ekstra tid', text: '10 sekunder ekstra i alle ture i Kort sagt', color: '#ffe14d', powerup: true, points: 0 },
  free: { icon: '🛟', name: 'Gratis gæt', text: 'Gæt, uden at et forkert svar koster point', color: '#a855f7', powerup: true, points: 0 },
  point: { icon: '⭐', name: 'Gratis point', text: 'Holdet får 1 point', color: '#39ff88', powerup: false, points: 1 },
  point2: { icon: '🌟', name: '2 point', text: 'Holdet får 2 point', color: '#ff8a3d', powerup: false, points: 2 },
  // Nitten er ikke på hjulene mere, men et gammelt åbent vindue kan stadig sende den.
  nitten: { icon: '🍋', name: 'Nitten', text: 'Absolut ingenting!', color: '#a855f7', powerup: false, points: 0 },
  cheers: { icon: '🥂', name: 'Skål!', text: 'Hele selskabet skal skåle', color: '#ff2bd6', powerup: false, points: 0 },
  minus: { icon: '💀', name: 'Minus 1', text: 'Holdet mister 1 point', color: '#ff4d6d', powerup: false, points: -1 },
} as const

export type WheelField = keyof typeof WHEEL_FIELDS
/** Felterne på Taberhjulet. Det hjælper et hold, der er bagud, så der er kun gode ting på det. */
export const ALL_FIELDS: WheelField[] = ['second', 'time', 'free', 'point', 'point2']
/** Felterne, hosten har slået til. Lister fra før Taberhjulet har felter, der ikke findes mere, og nulstilles til alle. */
export const enabledFields = (enabled: WheelField[]) => (enabled.every((f) => ALL_FIELDS.includes(f)) ? enabled : ALL_FIELDS)
export const POWERUP_KINDS = ['double', 'second', 'time', 'free'] as const
export type PowerupKind = (typeof POWERUP_KINDS)[number]
/** Fordelene, hosten kan give for et godt holdnavn eller billede, mens reglerne forklares på spillepladen. */
export const START_PERKS: PowerupKind[] = ['free', 'time', 'second']

/** Hvor meget Ekstra tid lægger til uret. Gælder i alle holdets ture og bliver ikke brugt op. */
export const EXTRA_TIME_MS = 10_000

/** 'chance' er Lykkehjulet, der er en fast del af showet: ét minus, én skål, resten gevinst. 'lucky' er Taberhjulet, som hosten tager frem, når et hold er langt bagud. 'buzzer' er et Lykkehjul uden minus til holdet med den bedste buzzerlyd. */
export type WheelMode = 'lucky' | 'chance' | 'buzzer'
export const WHEEL_NAME: Record<WheelMode, string> = { lucky: 'Taberhjul', chance: 'Lykkehjul', buzzer: 'Lykkehjul' }

/** Ét felt er Minus 1, og ét er Skål! Resten er 1 point, 2 point og to af hver fordel; uden power-ups kun point. */
const chanceFields = (powerups: boolean): WheelField[] =>
  powerups ? ['minus', 'second', 'point', 'free', 'time', 'cheers', 'second', 'point2', 'free', 'time'] : ['minus', 'point', 'point2', 'cheers', 'point2', 'point']

/** Præmiehjulet for den bedste buzzerlyd. Rækkefølgen holder ens felter fra hinanden. */
const BUZZER_FIELDS: WheelField[] = ['free', 'point', 'cheers', 'free', 'point2', 'point', 'cheers']

export type WheelSpin = {
  /** Bruges også som id på pointhændelsen, så et resultat aldrig kan give point to gange. */
  id: string
  startedAt: number
  /** Resultatet trækkes først, når hosten trykker STOP. */
  stoppedAt: number | null
  result: WheelField | null
  /** Pladsen på hjulet, der blev trukket. Samme felt kan stå der flere gange. */
  slot: number
  /** Hvor i feltet hjulet standser (0-1). */
  frac: number
  /** Er point eller power-up givet til holdet? */
  applied: boolean
}

export type WheelState = {
  mode: WheelMode
  /** Felterne, hosten har slået til. Huskes gennem hele showet. */
  enabled: WheelField[]
  /** Pladserne på hjulet nu, i rækkefølge. Uden power-ups, hvis runden ikke tillader dem. */
  fields: WheelField[]
  teamId: string | null
  /** Scenen, der vises igen, når hjulet lukkes. */
  returnTo: Scene
  spin: WheelSpin | null
  /** Holdene, der har fået deres tur, siden hjulet blev åbnet. */
  spun?: string[]
}

/** Så længe står resultatet på skærmen, før turen på Lykkehjulet går videre til næste hold af sig selv. */
export const RESULT_MS = 7000

/** Det næste hold, der mangler sin tur på Lykkehjulet. Taberhjulet er til ét hold ad gangen. */
export function nextSpinner<T extends Pick<Team, 'id' | 'sort'>>({ mode, spun = [] }: Pick<WheelState, 'mode' | 'spun'>, teams: T[]): T | undefined {
  if (mode !== 'chance') return undefined
  return [...teams].sort((a, b) => a.sort - b.sort).find((t) => !spun.includes(t.id))
}

export const initialWheel = (): WheelState => ({ mode: 'lucky', enabled: ALL_FIELDS, fields: ALL_FIELDS, teamId: null, returnTo: 'scoreboard', spin: null })

export function wheelFields(mode: WheelMode, enabled: WheelField[], powerupsAllowed: boolean): WheelField[] {
  if (mode === 'chance') return chanceFields(powerupsAllowed)
  if (mode === 'buzzer') return BUZZER_FIELDS.filter((f) => powerupsAllowed || !WHEEL_FIELDS[f].powerup)
  const on = enabledFields(enabled)
  return ALL_FIELDS.filter((f) => on.includes(f) && (powerupsAllowed || !WHEEL_FIELDS[f].powerup))
}

/** Alle pladser har samme sandsynlighed. Intet afgøres, før der trykkes STOP. */
export function drawResult(fields: WheelField[], random: () => number = secureRandom): Pick<WheelSpin, 'result' | 'slot' | 'frac'> {
  const slot = Math.floor(random() * fields.length)
  return { result: fields[slot], slot, frac: 0.12 + random() * 0.76 }
}
const secureRandom = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32

// ---------- Bevægelse ----------

/** Omdrejninger pr. ms ved fuld fart. */
const SPEED = 1.1 / 1000
const RAMP_MS = 350
/** Fra STOP til hjulet står stille. Samme tid hver gang, så kontrolpanelet ved, hvornår resultatet må vises. */
export const STOP_MS = 7000

/** Omdrejninger siden SPIN: kommer op i fart og kører så jævnt. */
export const spinTurns = (ms: number) => SPEED * (ms - RAMP_MS * (1 - Math.exp(-ms / RAMP_MS)))

/** Hjulets hvilestilling (0-1 omdrejning), når pilen peger på pladsen. */
export function restTurn(slots: number, slot: number, frac: number): number {
  return 1 - (slot + frac) / slots
}

/** Hjulets slutposition: 2-3 omdrejninger videre fra `from`. */
export function stopTarget(from: number, rest: number): number {
  const min = from + 2
  return min + ((((rest - min) % 1) + 1) % 1)
}

/** Bremser fra fuld fart til stilstand uden ryk ved STOP: starthastigheden er den samme som før. */
export function stopTurns(from: number, target: number, ms: number): number {
  if (ms >= STOP_MS) return target
  const distance = target - from
  const power = (SPEED * STOP_MS) / distance
  return from + distance * (1 - (1 - ms / STOP_MS) ** power)
}

/** Pladsen under pilen ved en given stilling. */
export function slotAt(slots: number, turn: number): number {
  const t = (((-turn % 1) + 1) % 1) * slots
  return Math.min(slots - 1, Math.floor(t))
}

// ---------- Power-ups ----------

export type Powerups = {
  double: number
  second: number
  time: number
  free: number
  /** Double Up i spil: spørgsmålets id, timerrundens id eller 'next' (næste spørgsmål). */
  armed: string | null
  /** Gratis gæt i spil: et forkert svar på dette spørgsmål koster ikke noget. 'next' = det næste spørgsmål. */
  shield: string | null
  /** Senest brugt. Skærmen viser det, når id'et skifter. */
  used: { id: string; kind: PowerupKind } | null
}

export const powerupsOf = (t: Pick<Team, 'powerups'>): Powerups => ({ double: 0, second: 0, time: 0, free: 0, armed: null, shield: null, used: null, ...t.powerups })

export const givePowerup = (p: Powerups, kind: PowerupKind, n = 1): Powerups => ({ ...p, [kind]: Math.max(0, p[kind] + n) })

/** Hvad gælder en Double Up for, hvis den bruges nu? */
export function armTarget(live: LiveState): string {
  const c = live.content
  if (c?.kind === 'question' && c.answer === null) return c.questionId
  if (c?.kind === 'timer') return c.roundId
  return 'next'
}

const shieldTarget = ({ content: c }: LiveState) => (c?.kind === 'question' && c.answer === null && !c.task ? c.questionId : 'next')

export function isDoubled(p: Powerups, live: LiveState): boolean {
  if (p.armed === null) return false
  const c = live.content
  return p.armed === 'next' || (c?.kind === 'question' && c.questionId === p.armed) || (c?.kind === 'timer' && c.roundId === p.armed)
}

export function isShielded(p: Powerups, live: LiveState): boolean {
  const c = live.content
  return c?.kind === 'question' && c.questionId === p.shield
}

export function spendPowerup(p: Powerups, kind: PowerupKind, live: LiveState, id: string): Powerups {
  if (p[kind] < 1) return p
  return { ...givePowerup(p, kind, -1), used: { id, kind }, armed: kind === 'double' ? armTarget(live) : p.armed, shield: kind === 'free' ? shieldTarget(live) : p.shield }
}
