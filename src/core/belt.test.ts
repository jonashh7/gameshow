import { describe, expect, it } from 'vitest'
import { BELT_REASON, beltAwarded, beltHolder, isWrestling } from './belt'
import { publishQuestion, questionSchema, roundSchema } from './content'
import { nextAction } from './nextAction'
import { emptySnapshot, type ScoreEvent, type Snapshot } from './types'

const round = roundSchema.parse({ id: 'r', sort: 0, kind: 'sequence', title: 'Hvad tænker jeg på?', config: { introVideo: 'baelte', readAloud: true, penalty: 1, maxPoints: 3, breakingNews: true } })
const clued = questionSchema.parse({ id: 'a', roundId: 'r', sort: 0, prompt: 'Hvem er jeg?', answer: 'HEMMELIGT SVAR', clues: ['HEMMELIG1', 'HEMMELIG2', 'HEMMELIG3'] })
const picture = questionSchema.parse({ id: 'b', roundId: 'r', sort: 1, prompt: 'Hvad sker der?', answer: 'Svaret', points: 3, media: { kind: 'image', url: 'x.jpg' } })
const event = (id: string, teamId: string, delta: number, at: number, extra: Partial<ScoreEvent> = {}): ScoreEvent => ({ id, teamId, delta, reason: '', undoOf: null, createdAt: new Date(at).toISOString(), ...extra })
const show = (q: typeof clued, step: number, answered = false) => publishQuestion(q, round, { number: q.sort + 1, total: 2, step, answered, beltFrom: 1000, matchFrom: 1500 })

describe('Mesterbæltet', () => {
  it('giver 3, 2 og 1 point og sender aldrig ledetrådene til skærmen', () => {
    expect([0, 1, 2, 3].map((s) => show(clued, s).points)).toEqual([3, 3, 2, 1])
    expect(JSON.stringify(show(clued, 3))).not.toMatch(/HEMMELIG/)
    expect(show(clued, 2)).toMatchObject({ clue: { at: 2, total: 3 }, penalty: 1 })
    expect(show(picture, 0)).toMatchObject({ points: 3, media: { url: 'x.jpg' } })
  })
  it('giver bæltet til det hold, der sidst fik point i runden, også efter en fortrydelse', () => {
    const e = [event('0', 'blå', 5, 500), event('1', 'rød', 3, 2000), event('2', 'blå', 2, 3000), event('3', 'rød', -1, 4000), event('4', 'rød', 2, 4500, { reason: 'Taberhjul' })]
    expect(beltHolder(e, 1000)).toBe('blå')
    expect(beltHolder([...e, event('5', 'blå', -2, 5000, { undoOf: '2' })], 1000)).toBe('rød')
    expect(beltHolder(e, 9000)).toBeNull()
  })
  it('deler bæltets point ud én gang efter hovedkampen', () => {
    const base = emptySnapshot('t')
    const at = (events: ScoreEvent[], q = picture) => {
      const snapshot: Snapshot = { ...base, events, teams: [{ id: 'rød', name: 'Rød', color: '#f00', photoUrl: null, sort: 0 }], live: { ...base.live, isLive: true, scene: 'content', content: show(q, 3, true) } }
      return nextAction({ snapshot, content: { rounds: [round], questions: [clued, picture] }, now: 9000 })
    }
    const won = event('1', 'rød', 3, 2000)
    expect(at([won], clued).run?.do).toBe('break')
    expect(at([won]).run).toEqual({ do: 'belt', teamId: 'rød' })
    expect(beltAwarded([event('2', 'rød', 1, 3000, { reason: BELT_REASON })], 1000)).toBe(true)
    expect(at([won, event('2', 'rød', 1, 3000, { reason: BELT_REASON })]).run?.do).toBe('winner')
    expect(at([]).run?.do).toBe('winner')
  })
  it('springer resten af ledetrådene over, når kampen er vundet', () => {
    const base = emptySnapshot('t')
    const at = (events: ScoreEvent[]) => nextAction({ snapshot: { ...base, events, live: { ...base.live, isLive: true, scene: 'content', content: show(clued, 1) } }, content: { rounds: [round], questions: [clued, picture] }, now: 9000 }).run?.do
    expect(at([event('1', 'rød', 3, 1200)])).toBe('step') // vandt kampen før
    expect(at([event('1', 'rød', -1, 2000)])).toBe('step')
    expect(at([event('1', 'rød', 3, 2000)])).toBe('answer')
  })
  it('lader hosten give fra 1 til 3 point for et billede, men ikke for ledetråde', () => {
    expect(publishQuestion({ ...picture, points: null }, round, { number: 1, total: 2, step: 0, answered: false }).maxPoints).toBe(3)
    expect(show(clued, 1).maxPoints).toBeUndefined()
  })
  it('kender Body Slam-udgaven på titlen', () => {
    expect(['Body Slam Edition', 'BODYSLAM 2027', "Jonas's store nytårs quiz 2026"].map(isWrestling)).toEqual([true, true, false])
  })
})
