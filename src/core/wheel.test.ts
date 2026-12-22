import { describe, expect, it } from 'vitest'
import { reduce } from './reducer'
import { emptySnapshot, initialLive, type Team } from './types'
import {
  ALL_FIELDS, drawResult, fieldAt, isDoubled, powerupsOf, restTurn, spendPowerup, spinTurns, STOP_MS, stopTarget, stopTurns, wheelFields, type WheelField,
} from './wheel'

const sets: WheelField[][] = [ALL_FIELDS, ['point'], ['double', 'minus'], ['double', 'second', 'point', 'cheers']]

describe('hjulets bevægelse', () => {
  it('standser altid på det trukne felt', () => {
    for (const fields of sets)
      for (const f of fields)
        for (const frac of [0.12, 0.5, 0.88])
          for (const from of [0, 0.37, 4.91, 123.456]) {
            const target = stopTarget(from, restTurn(fields, f, frac))
            expect(target - from).toBeGreaterThanOrEqual(2)
            expect(target - from).toBeLessThan(3.0001)
            expect(fieldAt(fields, stopTurns(from, target, STOP_MS))).toBe(f)
          }
  })
  it('bremser jævnt uden ryk og aldrig baglæns', () => {
    const v = (spinTurns(5001) - spinTurns(5000))
    for (const target of [12, 12.5, 12.99]) {
      expect(stopTurns(10, target, 1) - 10).toBeCloseTo(v, 5)
      let prev = 10
      for (let ms = 0; ms <= STOP_MS; ms += 50) {
        const now = stopTurns(10, target, ms)
        expect(now).toBeGreaterThanOrEqual(prev)
        prev = now
      }
    }
  })
})

describe('felter og lodtrækning', () => {
  it('fjerner power-ups i runder uden power-ups', () => expect(wheelFields(ALL_FIELDS, false)).toEqual(['point', 'nitten', 'cheers', 'minus']))
  it('viser kun aktive felter', () => expect(wheelFields(['minus', 'point'], true)).toEqual(['point', 'minus']))
  it('rammer alle felter lige ofte', () => {
    const n = { double: 0, second: 0, point: 0, nitten: 0, cheers: 0, minus: 0 }
    for (let i = 0; i < 12000; i++) n[drawResult(ALL_FIELDS).result]++
    for (const f of ALL_FIELDS) expect(Math.abs(n[f] - 2000)).toBeLessThan(250)
  })
})

describe('power-ups', () => {
  const live = initialLive()
  const question = (id: string) => ({ ...live, content: { kind: 'question', questionId: id, roundId: 'r', answer: null } as never })
  it('Double Up gælder kun det spørgsmål, den blev brugt på', () => {
    const p = spendPowerup({ ...powerupsOf({}), double: 1 }, 'double', question('a'), 'x')
    expect(p.double).toBe(0)
    expect(isDoubled(p, question('a'))).toBe(true)
    expect(isDoubled(p, question('b'))).toBe(false)
  })
  it('kan ikke bruges, når holdet ingen har', () => expect(isDoubled(spendPowerup(powerupsOf({}), 'double', live, 'x'), live)).toBe(false))
  it('nulstilles ved genstart, men hjulets felter huskes', () => {
    const team: Team = { id: 't', name: 'A', color: '#fff', photoUrl: null, sort: 0, powerups: { double: 2 } }
    const s = { ...emptySnapshot('x'), teams: [team] }
    s.live = { ...s.live, wheel: { ...s.live.wheel, enabled: ['point'], teamId: 't' } }
    const r = reduce(s, { type: 'show.restart', keepTeams: true })
    expect(powerupsOf(r.teams[0]).double).toBe(0)
    expect(r.live.wheel).toMatchObject({ enabled: ['point'], teamId: null, spin: null })
  })
})
