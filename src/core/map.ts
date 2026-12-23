import { guessHint, introVideo, type LiveMap, type MapStop, type Round } from './content'

/** Et stop på vejen: feltet på spillepladen, og runden det hører til (chancehjul og vinder har ingen). */
export type Stop = MapStop & { round?: Round }

/**
 * Vejen gennem runderne frem til vinderen. Chancehjulet ligger efter kategoripladen.
 * Hemmelige runder (med gættelyn eller finalevideo) får hverken navn eller grafik med ud til skærmen.
 */
export function route(rounds: Round[]): Stop[] {
  const stops: Stop[] = []
  for (const r of rounds.filter((r) => r.enabled).sort((a, b) => a.sort - b.sort)) {
    if (guessHint(r) || introVideo(r) === 'finale') stops.push({ art: 'secret', title: '???', round: r })
    else stops.push({ art: artOf(r), title: r.title, round: r })
    if (r.kind === 'board') stops.push({ art: 'chance', title: 'Chancehjulet' })
  }
  stops.push({ art: 'winner', title: 'Vinderen' })
  return stops
}

/** Spillepladen, som skærmen får den: kun grafik og navne. */
export function publishMap(rounds: Round[], travel: Pick<LiveMap, 'at' | 'from' | 'startedAt'> = {}): LiveMap {
  return { kind: 'map', roundId: '', stops: route(rounds).map(({ art, title }) => ({ art, title })), ...travel }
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
