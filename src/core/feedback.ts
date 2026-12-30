import type { LiveQuestion } from './content'
import type { LiveState, ScoreEvent, Team } from './types'
import { WHEEL_NAME } from './wheel'

/** Ældre hændelser er gamle point, der først blev hentet nu (genindlæsning eller net, der har været væk). */
const FRESH_MS = 20_000

/** Minuspoint for et forkert svar. Det røde kryds har allerede en lyd. */
export const WRONG_REASON = 'Forkert svar'

/** Lyden til nye point. Fortrydelser er tavse, og hjulet og krydset har deres egne lyde. */
export function scoreSound(fresh: ScoreEvent[], now: number): 'rigtigt' | 'minus' | null {
  const silent: string[] = [...Object.values(WHEEL_NAME), WRONG_REASON]
  const heard = fresh.filter((e) => !e.undoOf && e.delta !== 0 && !silent.includes(e.reason) && now - Date.parse(e.createdAt) < FRESH_MS)
  if (heard.length === 0) return null
  return heard.some((e) => e.delta > 0) ? 'rigtigt' : 'minus'
}

export const questionOnScreen = (live: LiveState): LiveQuestion | null =>
  live.isLive && live.scene === 'content' && live.content?.kind === 'question' ? live.content : null

/** Hvad skete der med spørgsmålet på skærmen? */
export function questionSound(prev: LiveQuestion | null, next: LiveQuestion | null): 'forkert' | 'afsloer' | null {
  if (!prev || !next || prev.questionId !== next.questionId) return null
  if ((next.wrong ?? 0) > (prev.wrong ?? 0)) return 'forkert'
  // I musikquizzen starter hele sangen sammen med svaret, og den skal have lov at spille alene.
  if (prev.answer === null && next.answer !== null && !next.mediaPlaying) return 'afsloer'
  return null
}

/** Point og fordele står fast nederst under selve spillet og på spillepladen, men ikke under introer (heller ikke Lykkehjulets på pladen), på pointtavlen eller før vinderen er kåret. */
export function showsScoreBar(live: LiveState, teams: Team[]): boolean {
  if (!live.isLive || teams.length === 0) return false
  if (live.scene === 'content') return live.content !== null && live.content.kind !== 'round-intro' && live.content.kind !== 'wheel-intro' && !(live.content.kind === 'map' && live.content.surprise)
  return live.scene === 'wheel' || live.scene === 'pause'
}

/**
 * Fra finalen begynder, til vinderen kåres, må skærmen ikke vise, hvem der fører, så kåringen bliver spændende.
 * Gælder også, når pause, VAR eller et hjul ligger oven på, for indholdet bliver stående nedenunder.
 */
export function scoresHidden({ content: c }: Pick<LiveState, 'content'>): boolean {
  if (c?.kind === 'question') return c.secretScores === true
  if (c?.kind === 'round-intro') return c.video === 'finale'
  if (c?.kind === 'map') {
    const finale = c.stops.findIndex((s) => s.art === 'secret')
    return finale >= 0 && c.at !== undefined && c.at >= finale
  }
  return c?.kind === 'guess'
}
