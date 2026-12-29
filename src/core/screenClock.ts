import type { LiveState } from './types'

/** Så langt må hostens ur være foran skærmens. */
const MAX_AHEAD_MS = 60_000
/** Er tidspunktet ældre end det her, er det ikke uret, men en ændring, der er startet et stykke inde eller kom sent frem. */
const MAX_BEHIND_MS = 8_000

/**
 * Kontrolpanelet kan køre på en telefon og skærmen på en computer, og deres ure går sjældent ens.
 * Sange og introer følger tidspunktet, de blev startet. Derfor oversættes det til skærmens eget ur.
 *
 * Ser skærmen selv noget blive startet, begynder det nu og fra begyndelsen, også når beskeden var længe om at komme frem.
 * Forskellen på urene huskes til resten. Den mindste måling er den bedste, for resten er ventetid på nettet.
 * Et tidspunkt oversættes kun én gang, så en sang aldrig hopper.
 */
export function createScreenClock(clock: () => number = Date.now) {
  let skew: number | null = null
  const known = new Map<number, number>()

  /** `fresh`: ændringen er lige sket, og skærmen så det. */
  const local = (hostTime: number, fresh: boolean): number => {
    const before = known.get(hostTime)
    if (before !== undefined) return before
    const lag = clock() - hostTime
    const starts = fresh && lag > -MAX_AHEAD_MS && lag < MAX_BEHIND_MS
    if (starts) skew = skew === null ? lag : Math.min(skew, lag)
    const at = hostTime + (starts ? lag : (skew ?? 0))
    known.set(hostTime, at)
    return at
  }

  let last: { live: LiveState; out: LiveState } | null = null
  /** Live-tilstanden med tidspunkter i skærmens eget ur. */
  return (live: LiveState, seen: boolean): LiveState => {
    if (last?.live === live) return last.out
    const time = (t: number) => local(t, seen)
    const c = live.content
    const out: LiveState = {
      ...live,
      introStartedAt: live.introStartedAt && time(live.introStartedAt),
      winnerAt: live.winnerAt && time(live.winnerAt),
      corksAt: live.corksAt && time(live.corksAt),
      content: c && 'startedAt' in c && c.startedAt ? { ...c, startedAt: time(c.startedAt) } : c,
    }
    last = { live, out }
    return out
  }
}
