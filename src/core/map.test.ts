import { describe, expect, it } from 'vitest'
import { seedRounds } from '../features/content/seed'
import { publishMap, route, withBuzzer } from './map'

describe('publishMap', () => {
  const rounds = seedRounds()
  rounds[rounds.length - 1].config = { introVideo: 'finale' }
  const wheel = route(rounds).findIndex((s) => s.art === 'chance')

  it('viser buzzeren ved Hvad tænker jeg på?', () => {
    expect(route(rounds).find((s) => s.title === 'Hvad tænker jeg på?')?.art).toBe('buzzer')
    expect(withBuzzer([{ art: 'round', title: 'Hvad tænker jeg på?' }, { art: 'round', title: 'Andet' }]).map((s) => s.art)).toEqual(['buzzer', 'round'])
  })
  it('skjuler finalen, og Lykkehjulet indtil det har været der', () => {
    for (const map of [publishMap(rounds), publishMap(rounds, { at: wheel - 1, from: wheel - 2, startedAt: 1 })]) {
      expect(map.stops.at(-1)!.art).toBe('winner')
      expect(JSON.stringify(map)).not.toMatch(/TV 2|hjul|chance/i)
    }
  })
  it('lader hjulet dukke op midt på vejen til den næste runde', () => {
    const { stops, at, from, surprise } = publishMap(rounds, { at: wheel, from: wheel - 1, startedAt: 1 })
    expect(stops[from!].art).toBe('board')
    expect(at).toBe(from! + 0.5)
    expect(surprise).toEqual({ place: at, title: 'Lykkehjulet' })
    expect(JSON.stringify(stops)).not.toMatch(/hjul|chance/i)
  })
  it('har hjulet som et almindeligt felt, når det har været der', () => {
    for (const map of [publishMap(rounds, { at: wheel }), publishMap(rounds, { at: wheel + 1, from: wheel, startedAt: 1 }), publishMap(rounds, { at: wheel + 3 })]) {
      expect(map.stops[wheel]).toEqual({ art: 'chance', title: 'Lykkehjulet' })
      expect(map.stops).toHaveLength(route(rounds).length)
      expect(map.surprise).toBeUndefined()
      expect(JSON.stringify(map)).not.toMatch(/TV 2/)
    }
    expect(publishMap(rounds, { at: wheel + 1, from: wheel, startedAt: 1 })).toMatchObject({ at: wheel + 1, from: wheel })
  })
})
