import { introVideo, isFinale, isTiebreak, type LiveMap, type MapStop, type Round } from './content'
import { WHEEL_NAME } from './wheel'

/** Et stop på vejen: feltet på spillepladen, og runden det hører til (hjulet og vinderen har ingen). */
export type Stop = MapStop & { round?: Round }

/**
 * Vejen gennem runderne frem til vinderen. Lykkehjulet ligger efter kategoripladen.
 * Omkampen er ikke med, for den trykker hosten selv frem.
 * Hemmelige runder (med gættelyn eller finalevideo) får hverken navn eller grafik med ud til skærmen.
 */
export function route(rounds: Round[]): Stop[] {
  const stops: Stop[] = []
  for (const r of rounds.filter((r) => r.enabled && !isTiebreak(r)).sort((a, b) => a.sort - b.sort)) {
    if (isFinale(r)) stops.push({ art: 'secret', title: '???', round: r })
    else stops.push({ art: artOf(r), title: r.title, round: r })
    if (r.kind === 'board') stops.push({ art: 'chance', title: `${WHEEL_NAME.chance}et` })
  }
  stops.push({ art: 'winner', title: 'Vinderen' })
  return stops
}

/**
 * Spillepladen, som skærmen får den: kun grafik og navne. `at` og `from` er pladser i route().
 * Lykkehjulet er en overraskelse. Det mangler på pladen, indtil holdene rammer det midt mellem to felter
 * (så dets plads er et halvt tal). Når det har været der, er det et almindeligt felt.
 */
export function publishMap(rounds: Round[], travel: Pick<LiveMap, 'at' | 'from' | 'startedAt'> = {}): LiveMap {
  const stops = route(rounds)
  const { at, from, startedAt } = travel
  const isWheel = (i: number) => stops[i]?.art === 'chance'
  const ambush = at !== undefined && startedAt !== undefined && isWheel(at)
  const hidden = (i: number) => isWheel(i) && (at === undefined || i > at || (ambush && i === at))
  const place = (i: number) => i - stops.slice(0, i).filter((_, k) => hidden(k)).length - (hidden(i) ? 0.5 : 0)
  return {
    kind: 'map',
    roundId: '',
    stops: stops.filter((_, i) => !hidden(i)).map(({ art, title }) => ({ art, title })),
    ...(at !== undefined && { at: place(at) }),
    ...(from !== undefined && { from: place(from) }),
    ...(startedAt !== undefined && { startedAt }),
    ...(ambush && { surprise: { place: place(at), title: stops[at].title } }),
  }
}

/** Er kontrolpanelet ikke genindlæst, siden buzzerrunden skiftede navn, sender det en stjerne. Skærmen viser alligevel buzzeren. */
export const withBuzzer = (stops: MapStop[]): MapStop[] => stops.map((s) => (s.art === 'round' && /tænker jeg på/i.test(s.title) ? { ...s, art: 'buzzer' } : s))

/** Grafikken følger rundens type, så den holder, selvom runden får nyt navn. */
function artOf(r: Round): MapStop['art'] {
  if (r.kind === 'board') return 'board'
  if (r.kind === 'timer') return 'timer'
  if (introVideo(r) === 'mixtape') return 'mixtape'
  if (introVideo(r) === 'aftraekker') return 'buzzer'
  if (introVideo(r) === 'baelte') return 'belt'
  if (/2026\?/.test(r.title)) return 'yesno'
  return 'round'
}
