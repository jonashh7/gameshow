import { describe, expect, it } from 'vitest'
import type { LiveMap, LiveQuestion } from './content'
import { questionSound, scoreSound, showsScoreBar } from './feedback'
import { initialLive, type LiveState, type ScoreEvent } from './types'

const now = Date.parse('2026-12-31T20:00:00Z')
const ev = (p: Partial<ScoreEvent>): ScoreEvent => ({ id: 'e', teamId: 't', delta: 1, reason: '', undoOf: null, createdAt: new Date(now).toISOString(), ...p })
const q = (p: Partial<LiveQuestion> = {}) => ({ kind: 'question', questionId: 'q', answer: null, mediaPlaying: false, ...p }) as LiveQuestion

describe('lyde', () => {
  it('plays for new points, but not for undo, wheel or old events', () => {
    expect(scoreSound([ev({})], now)).toBe('rigtigt')
    expect(scoreSound([ev({ delta: -1 })], now)).toBe('minus')
    expect(scoreSound([ev({ delta: -1, undoOf: 'x' })], now)).toBeNull()
    expect(scoreSound([ev({ reason: 'Lykkehjul' })], now)).toBeNull()
    expect(scoreSound([ev({})], now + 60_000)).toBeNull()
  })

  it('plays for wrong and revealed answers on the same question only', () => {
    expect(questionSound(q(), q({ wrong: 1 }))).toBe('forkert')
    expect(questionSound(q({ wrong: 1 }), q())).toBeNull()
    expect(questionSound(q(), q({ answer: 'x' }))).toBe('afsloer')
    expect(questionSound(q(), q({ answer: 'x', mediaPlaying: true }))).toBeNull()
    expect(questionSound(q(), q({ questionId: 'andet', answer: 'x' }))).toBeNull()
    expect(questionSound(null, q({ wrong: 1 }))).toBeNull()
  })
})

describe('pointbjælken', () => {
  const live = (p: Partial<LiveState>): LiveState => ({ ...initialLive(), isLive: true, ...p })
  const teams = [{ id: 't', name: 'T', color: '#fff', photoUrl: null, sort: 0 }]
  const map = { kind: 'map', roundId: '', stops: [] } as const satisfies LiveMap
  it('is on during play and on the board, but not during intros, the scoreboard or the winner reveal', () => {
    expect(showsScoreBar(live({ scene: 'content', content: q() }), teams)).toBe(true)
    expect(showsScoreBar(live({ scene: 'wheel' }), teams)).toBe(true)
    expect(showsScoreBar(live({ scene: 'content', content: map }), teams)).toBe(true)
    expect(showsScoreBar(live({ scene: 'content', content: { ...map, surprise: { place: 0.5, title: 'Hjul' } } }), teams)).toBe(false)
    expect(showsScoreBar(live({ scene: 'content', content: { kind: 'round-intro', roundId: 'r', number: 1, title: '', subtitle: '' } }), teams)).toBe(false)
    for (const scene of ['intro', 'scoreboard', 'winner', 'black', 'waiting'] as const) expect(showsScoreBar(live({ scene }), teams)).toBe(false)
    expect(showsScoreBar({ ...live({ scene: 'wheel' }), isLive: false }, teams)).toBe(false)
  })
})
