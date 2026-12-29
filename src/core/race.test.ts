import { describe, expect, it } from 'vitest'
import { racers } from './race'
import type { ScoreEvent, Team } from './types'

const teams: Team[] = ['A', 'B', 'C'].map((id, sort) => ({ id, name: id, color: '#fff', photoUrl: null, sort }))
const give = (teamId: string, delta: number): ScoreEvent => ({ id: teamId + delta, teamId, delta, reason: '', undoOf: null, createdAt: '2026-12-31T20:00:00Z' })

describe('neonræset', () => {
  it('slutter i samme rækkefølge som stillingen', () => {
    const [a, b, c] = racers(teams, [give('A', -2), give('B', 6), give('C', 2)])
    expect([a, b, c].map((r) => r.way.at(-1))).toEqual([0, 1, 0.5])
    expect([a.vehicle, b.vehicle, c.vehicle]).toEqual(['trehjuler', 'cabriolet', 'ladcykel'])
  })
  it('sætter alle på trehjuler, når det står lige', () => {
    const rows = racers(teams, [])
    expect(new Set(rows.map((r) => r.vehicle))).toEqual(new Set(['trehjuler']))
    expect(new Set(rows.map((r) => r.way.at(-1))).size).toBe(1)
  })
})
