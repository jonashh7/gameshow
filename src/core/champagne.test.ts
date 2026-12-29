import { describe, expect, it } from 'vitest'
import { BANG, FIRST_POP, pours } from './champagne'
import type { ScoreEvent, Team } from './types'

const make = (...ids: string[]): Team[] => ids.map((id, sort) => ({ id, name: id, color: '#fff', photoUrl: null, sort }))
const give = (teamId: string, delta: number): ScoreEvent => ({ id: teamId + delta, teamId, delta, reason: '', undoOf: null, createdAt: '2026-12-31T20:00:00Z' })

describe('champagnepropperne', () => {
  it('åbner sidstepladsen først og førerholdet sidst, med højder efter pointene', () => {
    const [a, b] = pours(make('A', 'B'), [give('A', 4), give('B', 8)])
    expect(a).toMatchObject({ share: 0.5, pop: 'pfft', popAt: FIRST_POP, leads: false })
    expect(b).toMatchObject({ share: 1, pop: 'bang', popAt: expect.closeTo(BANG), leads: true })
  })
  it('kan have minuspoint og hold i midten', () => {
    const rows = pours(make('A', 'B', 'C', 'D', 'E'), [give('A', -2), give('B', 6), give('C', 2), give('D', 4), give('E', 2)])
    expect(rows.map((r) => r.share)).toEqual([0, 1, 0.5, 0.75, 0.5])
    expect(rows[2].popAt).toBe(rows[4].popAt)
    expect(rows[2].popAt).toBeGreaterThan(FIRST_POP)
    expect(rows[3].popAt).toBeGreaterThan(rows[2].popAt)
    expect(rows[3].popAt).toBeLessThan(BANG)
  })
  it('lader alle poppe sammen, når det står lige', () => {
    for (const events of [[], [give('A', -3), give('B', -3)], [give('A', 5), give('B', 5)]])
      for (const r of pours(make('A', 'B'), events)) expect(r).toMatchObject({ share: 1, pop: 'bang', popAt: FIRST_POP, leads: true })
  })
})
