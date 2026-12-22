import { describe, expect, it } from 'vitest'
import { seedRounds } from '../features/content/seed'
import { publishMap } from './map'

describe('publishMap', () => {
  it('puts the wheel after the board and hides the finale', () => {
    const rounds = seedRounds()
    rounds[rounds.length - 1].config = { introVideo: 'finale' }
    const { stops } = publishMap(rounds)
    expect(stops[stops.findIndex((s) => s.art === 'board') + 1].art).toBe('chance')
    expect(stops.at(-1)!.art).toBe('winner')
    expect(JSON.stringify(stops)).not.toContain('TV 2')
  })
})
