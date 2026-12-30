import { describe, expect, it } from 'vitest'
import { publishQuestion, type LiveMap, type LiveQuestion, type Round } from './content'
import { questionSound, scoresHidden, scoreSound, showsScoreBar } from './feedback'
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

describe('hemmelige point i finalen', () => {
  const hidden = (content: LiveState['content']) => scoresHidden({ content })
  const stop = (art: LiveMap['stops'][number]['art']) => ({ art, title: '' })
  const map = (at?: number): LiveMap => ({ kind: 'map', roundId: '', stops: [stop('board'), stop('mixtape'), stop('secret'), stop('winner')], ...(at !== undefined && { at }) })
  it('skjuler fra rejsen til finalen og helt frem til kåringen, men ikke før', () => {
    expect([undefined, 0, 1, 2, 3].map((at) => hidden(map(at)))).toEqual([false, false, false, true, true])
    expect(hidden({ kind: 'guess', roundId: 'f', hint: '' })).toBe(true)
    const intro = { kind: 'round-intro', roundId: 'f', number: 7, title: '', subtitle: '' } as const
    expect(hidden({ ...intro, video: 'finale' })).toBe(true)
    expect(hidden({ ...intro, video: 'mixtape' })).toBe(false)
    expect(hidden(null)).toBe(false)
  })
  it('gælder finalens og omkampens spørgsmål, men ikke andre runder, hvor hosten læser op', () => {
    const question = { id: 'q', roundId: 'r', sort: 0, category: 'K', prompt: 'P', media: null, clues: [], zoom: null, answer: 'S', notes: '', points: null, phoneAnswer: false }
    const ask = (config: Round['config'], kind: Round['kind'] = 'sequence') =>
      publishQuestion(question, { id: 'r', sort: 0, kind, title: 'R', subtitle: '', enabled: true, defaultPoints: 1, powerupsAllowed: true, config }, { number: 1, total: 1, step: 0, answered: true })
    expect(hidden(ask({ introVideo: 'finale', readAloud: true }))).toBe(true)
    expect(hidden(ask({ guessHint: 'Hint' }))).toBe(true)
    expect(hidden(ask({ tiebreak: true, readAloud: true }))).toBe(true)
    expect(hidden(ask({ readAloud: true }))).toBe(false)
    expect(hidden(ask({}, 'board'))).toBe(false)
  })
})
