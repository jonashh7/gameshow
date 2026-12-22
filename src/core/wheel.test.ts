import { describe, expect, it } from 'vitest'
import { reduce } from './reducer'
import { emptySnapshot, initialLive, type Team } from './types'
import {
  ALL_FIELDS, drawResult, isDoubled, powerupsOf, restTurn, slotAt, spendPowerup, spinTurns, STOP_MS, stopTarget, stopTurns, wheelFields,
} from './wheel'

describe('hjulets bevægelse', () => {
  it('standser altid på den trukne plads', () => {
    for (const n of [1, 2, 3, 6, 8])
      for (let slot = 0; slot < n; slot++)
        for (const frac of [0.12, 0.5, 0.88])
          for (const from of [0, 0.37, 4.91, 123.456]) {
            const target = stopTarget(from, restTurn(n, slot, frac))
            expect(target - from).toBeGreaterThanOrEqual(2)
            expect(target - from).toBeLessThan(3.0001)
            expect(slotAt(n, stopTurns(from, target, STOP_MS))).toBe(slot)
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
  it('fjerner power-ups i runder uden power-ups', () => expect(wheelFields('lucky', ALL_FIELDS, false)).toEqual(['point', 'nitten', 'cheers', 'minus']))
  it('viser kun aktive felter', () => expect(wheelFields('lucky', ['minus', 'point'], true)).toEqual(['point', 'minus']))
  it('rammer alle felter lige ofte', () => {
    const n = { double: 0, second: 0, time: 0, free: 0, point: 0, point2: 0, nitten: 0, cheers: 0, minus: 0 }
    for (let i = 0; i < 12000; i++) n[drawResult(ALL_FIELDS).result!]++
    for (const f of ALL_FIELDS) expect(Math.abs(n[f] - 12000 / ALL_FIELDS.length)).toBeLessThan(250)
  })
})

describe('Chancehjulet', () => {
  for (const allowed of [true, false])
    it(`er 50/50 mellem minus og gevinst (power-ups: ${allowed})`, () => {
      const fields = wheelFields('chance', ['cheers'], allowed)
      expect(fields.filter((f) => f === 'minus')).toHaveLength(fields.length / 2)
      expect(fields.every((f) => ['minus', 'point', 'point2', ...(allowed ? ['double', 'second', 'time', 'free'] : [])].includes(f))).toBe(true)
      expect(fields.filter((f) => f === 'point2')).toHaveLength(1)
      let minus = 0
      for (let i = 0; i < 10000; i++) if (drawResult(fields).result === 'minus') minus++
      expect(Math.abs(minus - 5000)).toBeLessThan(300)
    })
  it('resultatet hører til den trukne plads', () => {
    const fields = wheelFields('chance', [], true)
    for (let i = 0; i < 200; i++) {
      const { slot, result } = drawResult(fields)
      expect(fields[slot]).toBe(result)
    }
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
