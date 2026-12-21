import { describe, expect, it } from 'vitest'
import { reduce } from './reducer'
import { lastUndoable, scoreFor, standings } from './scores'
import { emptySnapshot, type ScoreEvent, type Team } from './types'

const team = (id: string, sort = 0): Team => ({ id, name: id, color: '#fff', photoUrl: null, sort })
let n = 0
const ev = (teamId: string, delta: number, undoOf: string | null = null): ScoreEvent => ({
  id: `e${++n}`,
  teamId,
  delta,
  reason: '',
  undoOf,
  createdAt: '',
})

describe('scores', () => {
  it('sums deltas and allows negative', () => {
    const events = [ev('a', 2), ev('a', -1), ev('a', -3)]
    expect(scoreFor(events, 'a')).toBe(-2)
  })

  it('undo steps back one event at a time', () => {
    const e1 = ev('a', 2)
    const e2 = ev('b', 3)
    let events = [e1, e2]
    const u1 = lastUndoable(events)!
    expect(u1.id).toBe(e2.id)
    events = [...events, ev('b', -3, e2.id)]
    expect(lastUndoable(events)!.id).toBe(e1.id)
    events = [...events, ev('a', -2, e1.id)]
    expect(lastUndoable(events)).toBeNull()
    expect(scoreFor(events, 'a')).toBe(0)
    expect(scoreFor(events, 'b')).toBe(0)
  })

  it('ranks ties equally', () => {
    const rows = standings([team('a', 0), team('b', 1), team('c', 2)], [ev('a', 2), ev('b', 2), ev('c', 1)])
    expect(rows.map((r) => [r.team.id, r.rank])).toEqual([
      ['a', 1],
      ['b', 1],
      ['c', 3],
    ])
  })
})

describe('reducer', () => {
  it('removing a team removes its events', () => {
    let s = emptySnapshot('x')
    s = reduce(s, { type: 'team.add', team: team('a') })
    s = reduce(s, { type: 'score.add', event: ev('a', 1) })
    s = reduce(s, { type: 'team.remove', id: 'a' })
    expect(s.teams).toHaveLength(0)
    expect(s.events).toHaveLength(0)
  })

  it('live.set bumps version', () => {
    const s = reduce(emptySnapshot('x'), { type: 'live.set', patch: { isLive: true } })
    expect(s.live.isLive).toBe(true)
    expect(s.live.version).toBe(1)
  })

  it('ignores duplicate events', () => {
    const e = ev('a', 1)
    let s = reduce(emptySnapshot('x'), { type: 'score.add', event: e })
    s = reduce(s, { type: 'score.add', event: e })
    expect(s.events).toHaveLength(1)
  })
})

describe('show.restart', () => {
  it('clears points and live state, optionally keeps teams', () => {
    let s = emptySnapshot('x')
    s = reduce(s, { type: 'team.add', team: team('a') })
    s = reduce(s, { type: 'score.add', event: ev('a', 3) })
    s = reduce(s, { type: 'live.set', patch: { isLive: true, scene: 'scoreboard', defaultPoints: 2 } })
    const kept = reduce(s, { type: 'show.restart', keepTeams: true })
    expect(kept.events).toHaveLength(0)
    expect(kept.teams).toHaveLength(1)
    expect(kept.live.isLive).toBe(false)
    expect(kept.live.scene).toBe('waiting')
    expect(kept.live.version).toBeGreaterThan(s.live.version)
    expect(reduce(s, { type: 'show.restart', keepTeams: false }).teams).toHaveLength(0)
  })
})
