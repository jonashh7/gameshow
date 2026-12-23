import { guessHint, introVideo, type LiveMap, type MapStop, type Round } from './content'
import { WHEEL_NAME } from './wheel'

/** Et stop på vejen: feltet på spillepladen, og runden det hører til (hjulet og vinderen har ingen). */
export type Stop = MapStop & { round?: Round }

/**
 * Vejen gennem runderne frem til vinderen. Lykkehjulet ligger efter kategoripladen.
 * Hemmelige runder (med gættelyn eller finalevideo) får hverken navn eller grafik med ud til skærmen.
 */
export function route(rounds: Round[]): Stop[] {
  const stops: Stop[] = []
  for (const r of rounds.filter((r) => r.enabled).sort((a, b) => a.sort - b.sort)) {
    if (guessHint(r) || introVideo(r) === 'finale') stops.push({ art: 'secret', title: '???', round: r })
    else stops.push({ art: artOf(r), title: r.title, round: r })
    if (r.kind === 'board') stops.push({ art: 'chance', title: `${WHEEL_NAME.chance}et` })
  }
  stops.push({ art: 'winner', title: 'Vinderen' })
  return stops
}

/**
 * Spillepladen, som skærmen får den: kun grafik og navne. `at` og `from` er pladser i route().
 * Lykkehjulet er en overraskelse og er kun med, når holdene rammer det eller forlader det igen.
 * Det ligger midt mellem to felter, så dets plads er et halvt tal.
 */
export function publishMap(rounds: Round[], travel: Pick<LiveMap, 'at' | 'from' | 'startedAt'> = {}): LiveMap {
  const stops = route(rounds)
  const isWheel = (i?: number) => i !== undefined && stops[i]?.art === 'chance'
  const place = (i: number) => i - stops.slice(0, i).filter((s) => s.art === 'chance').length - (isWheel(i) ? 0.5 : 0)
  const { at, from, startedAt } = travel
  const wheel = isWheel(at) ? at : isWheel(from) ? from : undefined
  return {
    kind: 'map',
    roundId: '',
    stops: stops.filter((s) => s.art !== 'chance').map(({ art, title }) => ({ art, title })),
    ...(at !== undefined && { at: place(at) }),
    ...(from !== undefined && { from: place(from) }),
    ...(startedAt !== undefined && { startedAt }),
    ...(wheel !== undefined && { surprise: { place: place(wheel), title: stops[wheel].title } }),
  }
}

/** Grafikken følger rundens type, så den holder, selvom runden får nyt navn. */
function artOf(r: Round): MapStop['art'] {
  if (r.kind === 'board') return 'board'
  if (r.kind === 'timer') return 'timer'
  if (introVideo(r) === 'mixtape') return 'mixtape'
  if (/buzz|tryk før/i.test(r.title)) return 'buzzer'
  if (/2026\?/.test(r.title)) return 'yesno'
  return 'round'
}
