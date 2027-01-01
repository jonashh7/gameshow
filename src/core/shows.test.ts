import { describe, expect, it } from 'vitest'
import { resultOf, showLabel, slug } from './shows'
import { emptySnapshot, type Snapshot } from './types'

const snapshot = (): Snapshot => ({
  ...emptySnapshot('q'),
  title: 'Quiz',
  teams: [
    { id: 'a', name: 'A', color: '#111111', photoUrl: 'foto', sort: 0 },
    { id: 'b', name: 'B', color: '#222222', photoUrl: null, sort: 1 },
  ],
  events: [
    { id: '2', teamId: 'b', delta: 3, reason: 'Mixtape', undoOf: null, createdAt: '2026-12-31T22:00:00.000Z' },
    { id: '1', teamId: 'a', delta: 2, reason: '', undoOf: null, createdAt: '2026-12-31T21:56:07.419+00:00' },
  ],
})

describe('resultOf', () => {
  it('gemmer stillingen, og aftenen begynder ved det første point', () => {
    const r = resultOf(snapshot())!
    expect(r.started_at).toBe('2026-12-31T21:56:07.419Z')
    expect(r.teams.map((t) => [t.name, t.score, t.rank])).toEqual([['B', 3, 1], ['A', 2, 2]])
    expect(r.history.map((h) => h.team)).toEqual(['A', 'B'])
  })
  it('er tom uden point', () => expect(resultOf({ ...snapshot(), events: [] })).toBeNull())
})

describe('showLabel', () => {
  it('skelner mellem en quiz og dens Body Slam-udgave', () => {
    const show = { id: 'nytaar-2026', title: 'Nytårsquiz', subtitle: '', locked: true }
    expect(showLabel(show)).toBe('Låst · Nytårsquiz')
    expect(showLabel({ ...show, id: 'body-slam-2027', locked: false })).toBe('BODYSLAM EDITION · Nytårsquiz')
  })
})

describe('slug', () => {
  it.each([
    ['Body Slam Edition', 'body-slam-edition'],
    ["Jonas's nytårsquiz 2027!", 'jonas-s-nytaarsquiz-2027'],
    ['Æblegrød', 'aeblegroed'],
    ['!!', ''],
  ])('%s', (name, id) => expect(slug(name)).toBe(id))
})
