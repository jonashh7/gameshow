import { describe, expect, it } from 'vitest'
import { leadChange } from './lead'
import type { ScoreEvent, Team } from './types'

const team = (id: string): Team => ({ id, name: id, color: '#fff', photoUrl: null, sort: 0 })
const teams = [team('a'), team('b'), team('c')]
/** 'a2 b-1' = to point til a, så ét minus til b. '!1' fortryder hændelse nr. 1. */
const events = (s: string): ScoreEvent[] => {
  const out: ScoreEvent[] = []
  s.split(' ').forEach((x, i) => {
    const undo = x[0] === '!' ? out[Number(x.slice(1)) - 1] : null
    out.push({ id: `${i + 1}`, teamId: undo?.teamId ?? x[0], delta: undo ? -undo.delta : Number(x.slice(1)), reason: '', undoOf: undo?.id ?? null, createdAt: '2026-12-31T20:00:00Z' })
  })
  return out
}
const change = (s: string, t = teams) => {
  const c = leadChange(t, events(s))
  return c && `${c.id}: ${c.from.id}>${c.to.id} ${c.score}`
}

describe('leadChange', () => {
  it('finds the event that gave the lead', () => {
    expect(change('a1 b2')).toBe('2: a>b 2')
    expect(change('a1 b2 b1')).toBe('2: a>b 3')
    expect(change('a1 b2 a2')).toBe('3: b>a 3')
  })
  it('counts a lead lost through minus points', () => expect(change('a3 b2 a-2')).toBe('3: a>b 2'))
  it('ignores the first lead, ties and a leader who pulls ahead again', () => {
    expect(change('a1')).toBeNull()
    expect(change('a1 b1')).toBeNull()
    expect(change('a1 b1 a1')).toBeNull()
  })
  it('sees through a tie to the previous leader', () => expect(change('a1 b1 b1')).toBe('3: a>b 2'))
  it('treats undone points as never given', () => {
    expect(change('a1 b2 !2')).toBeNull()
    expect(change('a1 b2 a2 !3')).toBe('2: a>b 2')
  })
  it('ignores points from removed teams and a lone team', () => {
    expect(change('x5 a1 b2')).toBe('3: a>b 2')
    expect(change('a1 a2', [team('a')])).toBeNull()
  })
})
