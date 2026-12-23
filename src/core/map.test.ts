import { describe, expect, it } from 'vitest'
import { seedRounds } from '../features/content/seed'
import { publishMap, route } from './map'

describe('publishMap', () => {
  const rounds = seedRounds()
  rounds[rounds.length - 1].config = { introVideo: 'finale' }
  const wheel = route(rounds).findIndex((s) => s.art === 'chance')

  it('skjuler finalen og Lykkehjulet', () => {
    for (const map of [publishMap(rounds), publishMap(rounds, { at: wheel - 1, from: wheel - 2, startedAt: 1 }), publishMap(rounds, { at: wheel + 2, from: wheel + 1 })]) {
      expect(map.stops.at(-1)!.art).toBe('winner')
      expect(JSON.stringify(map)).not.toMatch(/TV 2|hjul|chance/i)
    }
  })
  it('lader hjulet dukke op midt på vejen til den næste runde', () => {
    const { stops, at, from, surprise } = publishMap(rounds, { at: wheel, from: wheel - 1, startedAt: 1 })
    expect(stops[from!].art).toBe('board')
    expect(at).toBe(from! + 0.5)
    expect(surprise).toEqual({ place: at, title: 'Lykkehjulet' })
    const onwards = publishMap(rounds, { at: wheel + 1, from: wheel, startedAt: 1 })
    expect(onwards).toMatchObject({ from: at, at: from! + 1, surprise })
  })
})
