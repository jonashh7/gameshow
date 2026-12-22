import { guessHint, introVideo, type LiveMap, type MapStop, type Round } from './content'

/**
 * Spillepladen: vejen gennem runderne frem til vinderen. Chancehjulet ligger efter kategoripladen.
 * Hemmelige runder (med gættelyn eller finalevideo) får hverken navn eller grafik med ud til skærmen.
 */
export function publishMap(rounds: Round[]): LiveMap {
  const stops: MapStop[] = []
  for (const r of rounds.filter((r) => r.enabled).sort((a, b) => a.sort - b.sort)) {
    if (guessHint(r) || introVideo(r) === 'finale') stops.push({ art: 'secret', title: '???' })
    else stops.push({ art: artOf(r), title: r.title })
    if (r.kind === 'board') stops.push({ art: 'chance', title: 'Chancehjulet' })
  }
  stops.push({ art: 'winner', title: 'Vinderen' })
  return { kind: 'map', roundId: '', stops }
}

/** Grafikken følger rundens type, så den holder, selvom runden får nyt navn. */
function artOf(r: Round): MapStop['art'] {
  if (r.kind === 'board') return 'board'
  if (r.kind === 'timer') return 'timer'
  if (introVideo(r) === 'mixtape') return 'mixtape'
  if (/buzz/i.test(r.title)) return 'buzzer'
  if (/2026\?/.test(r.title)) return 'yesno'
  return 'round'
}
