import { timerLeft, type LiveContent } from './content'
import { INTRO_SECONDS } from './music'
import type { LiveState } from './types'

/**
 * Hukommelsen bag "Tilbage" i kontrolpanelet: hvilke billeder har været på skærmen, og hvordan så de ud?
 * Ren funktion af de ændringer, panelet ser, så den virker, uanset hvilken knap eller enhed der skiftede billedet.
 * Point røres aldrig; de har deres egen Fortryd.
 */

export type Step = Pick<LiveState, 'scene' | 'content' | 'progress' | 'defaultPoints' | 'wheel' | 'introStartedAt'> & {
  /** Feltet, hosten havde valgt på kategoripladen. */
  tile: string | null
}

export type StepHistory = {
  /** Det seneste rigtige sted i showet. */
  now: Step | null
  /** Skærmen viser noget midlertidigt lige nu: pause, sort skærm, VAR-tjek eller en rejse på spillepladen. */
  away: boolean
  past: Step[]
}

export const emptyHistory = (): StepHistory => ({ now: null, away: false, past: [] })

const KEEP = 20

/** Indholdet i ro: uret står stille, og musikken holder pause, så intet løber videre, mens skærmen viser noget andet. */
export function atRest(c: LiveContent | null, now: number): LiveContent | null {
  if (c?.kind === 'timer' && c.endsAt !== null) return { ...c, remainingMs: timerLeft(c, now), endsAt: null }
  if (c?.kind === 'question' && c.mediaPlaying) return { ...c, mediaPlaying: false }
  return c
}

/** Navnet på et sted i showet. null = midlertidigt, og ikke noget at gå tilbage til. */
function contentKey(c: LiveContent | null): string | null {
  switch (c?.kind) {
    case undefined:
      return 'tom'
    case 'map':
      return c.startedAt === undefined ? `map ${c.at}` : null
    case 'wheel-intro':
      return null
    case 'question': {
      // Musikrundens stykker styres med deres egne knapper og er ikke skridt i sig selv.
      const step = c.snippet === undefined ? c.step : ''
      return ['question', c.questionId, step, c.answer !== null, c.task ? c.turn : '', c.winner].join(' ')
    }
    case 'round-intro':
      return `round-intro ${c.roundId} ${c.rules ? 'regler' : ''}`
    case 'break':
      return `break ${c.nextId}`
    case 'timer':
      return `timer ${c.roundId} ${c.turn ?? 1}`
    default:
      return `${c!.kind} ${c!.roundId}`
  }
}

type Place = Pick<LiveState, 'scene' | 'content' | 'wheel'>

function placeKey({ scene, content, wheel }: Place): string | null {
  switch (scene) {
    case 'pause':
    case 'black':
    case 'waiting':
    case 'var':
    case 'var-medhold':
    case 'var-afvist':
      return null
    case 'intro':
      return 'map undefined' // introen ender på spillepladen
    case 'wheel':
      return `wheel ${wheel.mode}`
    case 'winner':
      return 'winner'
    case 'scoreboard':
      return `scoreboard ${contentKey(content)}`
    case 'content':
      return contentKey(content)
  }
}

/** Følger med, hver gang skærmen ændrer sig. At vende tilbage til det forrige sted sletter skridtet igen. */
export function track(h: StepHistory, live: LiveState, tile: string | null, now: number): StepHistory {
  if (!live.isLive) return h.now || h.past.length ? emptyHistory() : h
  const key = placeKey(live)
  // Forlader vi stedet, huskes det valgte felt og tiden på uret.
  const left = h.now && !h.away ? { ...h.now, tile, content: atRest(h.now.content, now) } : h.now
  if (key === null) return h.away ? h : { ...h, now: left, away: true }

  const { scene, content, progress, defaultPoints, wheel, introStartedAt } = live
  const here: Step = { scene, content, progress, defaultPoints, wheel, introStartedAt, tile: null }
  const last = h.past.at(-1)
  if (!left || placeKey(left) === key) return { now: here, away: false, past: h.past }
  if (last && placeKey(last) === key) return { now: here, away: false, past: h.past.slice(0, -1) }
  return { now: here, away: false, past: [...h.past, left].slice(-KEEP) }
}

/** Stedet, "Tilbage" fører til. */
export const stepBefore = (h: StepHistory): Step | null => (h.away ? h.now : (h.past.at(-1) ?? null))

/** Ændringen, der viser stedet igen. `rules` er spillepladen, som den ser ud efter introen. */
export function restore({ scene, content, progress, defaultPoints, wheel, introStartedAt }: Step, live: LiveState, rules: LiveContent, now: number): Partial<LiveState> {
  const patch: Partial<LiveState> = { scene, resumeScene: null, content: atRest(content, now), progress, defaultPoints }
  if (scene === 'intro') {
    if (now - (introStartedAt ?? 0) < INTRO_SECONDS * 1000) return { ...patch, introStartedAt }
    return { ...patch, scene: 'content', content: rules }
  }
  // Hjulet, der er der nu, ved mest om, hvem der har spinnet.
  if (scene === 'wheel' && live.wheel.mode !== wheel.mode) return { ...patch, wheel }
  return patch
}
