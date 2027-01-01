import { describe, expect, it } from 'vitest'
import { isWon, isWrestling } from './belt'
import { publishQuestion, questionSchema, roundSchema } from './content'
import { champion } from './lead'
import { nextAction } from './nextAction'
import { emptySnapshot, type ScoreEvent } from './types'

const round = roundSchema.parse({ id: 'r', sort: 0, kind: 'sequence', title: 'Hvad tænker jeg på?', config: { introVideo: 'aftraekker', matches: true, readAloud: true, penalty: 1, maxPoints: 3, breakingNews: true } })
const clued = questionSchema.parse({ id: 'a', roundId: 'r', sort: 0, prompt: 'Hvem er jeg?', answer: 'HEMMELIGT SVAR', clues: ['HEMMELIG1', 'HEMMELIG2', 'HEMMELIG3'] })
const picture = questionSchema.parse({ id: 'b', roundId: 'r', sort: 1, prompt: 'Hvad sker der?', answer: 'Svaret', points: 3, media: { kind: 'image', url: 'x.jpg' } })
const event = (id: string, teamId: string, delta: number, at: number, extra: Partial<ScoreEvent> = {}): ScoreEvent => ({ id, teamId, delta, reason: '', undoOf: null, createdAt: new Date(at).toISOString(), ...extra })
const show = (q: typeof clued, step: number, answered = false) => publishQuestion(q, round, { number: q.sort + 1, total: 2, step, answered, matchFrom: 1500 })

describe('Mesterbæltet', () => {
  it('giver 3, 2 og 1 point og sender aldrig ledetrådene til skærmen', () => {
    expect([0, 1, 2, 3].map((s) => show(clued, s).points)).toEqual([3, 3, 2, 1])
    expect(JSON.stringify(show(clued, 3))).not.toMatch(/HEMMELIG/)
    expect(show(clued, 2)).toMatchObject({ clue: { at: 2, total: 3 }, penalty: 1 })
    expect(show(picture, 0)).toMatchObject({ points: 3, media: { url: 'x.jpg' } })
  })
  it('lader førerholdet have bæltet og mesteren beholde det, når det står lige', () => {
    const teams = ['rød', 'blå'].map((id, sort) => ({ id, name: id, color: '#f00', photoUrl: null, sort }))
    const e = [event('1', 'rød', 2, 1000), event('2', 'blå', 2, 2000), event('3', 'blå', 1, 3000), event('4', 'blå', -1, 4000, { undoOf: '3' })]
    expect([0, 1, 2, 3, 4].map((n) => champion(teams, e.slice(0, n))?.id ?? null)).toEqual([null, 'rød', 'rød', 'blå', 'rød'])
  })
  it('ved, om kampen er vundet, uden at tælle hjul og fortrudte point med', () => {
    expect(isWon([event('1', 'rød', 3, 900), event('2', 'rød', -1, 2000), event('3', 'rød', 2, 2000, { reason: 'Taberhjul' })], 1000)).toBe(false)
    expect(isWon([event('1', 'rød', 3, 2000)], 1000)).toBe(true)
    expect(isWon([event('1', 'rød', 3, 2000), event('2', 'rød', -3, 3000, { undoOf: '1' })], 1000)).toBe(false)
  })
  it('går videre til pausen og kåringen uden ekstra point', () => {
    const base = emptySnapshot('t')
    const at = (q: typeof clued) => nextAction({ snapshot: { ...base, live: { ...base.live, isLive: true, scene: 'content', content: show(q, 3, true) } }, content: { rounds: [round], questions: [clued, picture] }, now: 9000 }).run?.do
    expect([at(clued), at(picture)]).toEqual(['break', 'winner'])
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
  it('kender Body Slam-udgaven på adressen, så titlen kan være nytårsquizzens', () => {
    expect(['body-slam-2027', 'bodyslam', 'nytaar-2026'].map(isWrestling)).toEqual([true, true, false])
  })
})
