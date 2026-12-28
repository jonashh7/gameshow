import { describe, expect, it } from 'vitest'
import type { LiveContent } from './content'
import { reduce } from './reducer'
import { emptySnapshot, initialLive, type Team } from './types'
import {
  ALL_FIELDS, drawResult, isDoubled, isShielded, powerupsOf, restTurn, slotAt, spendPowerup, spinTurns, STOP_MS, stopTarget, stopTurns, WHEEL_FIELDS, wheelFields, type WheelField,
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
  it('fjerner power-ups i runder uden power-ups', () => expect(wheelFields('lucky', ALL_FIELDS, false)).toEqual(['point', 'point2']))
  it('viser kun aktive felter', () => expect(wheelFields('lucky', ['point', 'second'], true)).toEqual(['second', 'point']))
  it('har kun gode ting på Taberhjulet, også med en gammel liste', () => {
    const fields = wheelFields('lucky', ['nitten', 'minus', 'point'], true)
    expect(fields).toEqual(ALL_FIELDS)
    expect(fields.every((f) => WHEEL_FIELDS[f].powerup || WHEEL_FIELDS[f].points > 0)).toBe(true)
  })
  it('rammer alle felter lige ofte', () => {
    const n = { double: 0, second: 0, time: 0, free: 0, point: 0, point2: 0, nitten: 0, cheers: 0, minus: 0 }
    for (let i = 0; i < 12000; i++) n[drawResult(ALL_FIELDS).result!]++
    for (const f of ALL_FIELDS) expect(Math.abs(n[f] - 12000 / ALL_FIELDS.length)).toBeLessThan(250)
  })
})

describe('farver', () => {
  const clash = (fields: WheelField[]) => fields.length > 1 && fields.some((f, i) => WHEEL_FIELDS[f].color === WHEEL_FIELDS[fields[(i + 1) % fields.length]].color)
  it('har aldrig samme farve på to nabofelter, uanset hvilke felter der er slået til', () => {
    for (const allowed of [true, false]) {
      expect(clash(wheelFields('chance', [], allowed))).toBe(false)
      expect(clash(wheelFields('buzzer', [], allowed))).toBe(false)
      for (let bits = 1; bits < 2 ** ALL_FIELDS.length; bits++) expect(clash(wheelFields('lucky', ALL_FIELDS.filter((_, i) => bits & (1 << i)), allowed))).toBe(false)
    }
  })
})

describe('Lykkehjulet', () => {
  for (const allowed of [true, false])
    it(`har ét minusfelt, én skål og ingen Double Up (power-ups: ${allowed})`, () => {
      const fields = wheelFields('chance', ['cheers'], allowed)
      expect(fields.filter((f) => f === 'minus')).toHaveLength(1)
      expect(fields.filter((f) => f === 'cheers')).toHaveLength(1)
      expect(fields.every((f) => ['minus', 'cheers', 'point', 'point2', ...(allowed ? ['second', 'time', 'free'] : [])].includes(f))).toBe(true)
      if (allowed) expect(fields.filter((f) => f === 'point' || f === 'point2')).toEqual(['point', 'point2'])
      for (const f of ['second', 'time', 'free'] as const) expect(fields.filter((x) => x === f)).toHaveLength(allowed ? 2 : 0)
    })
  it('resultatet hører til den trukne plads', () => {
    const fields = wheelFields('chance', [], true)
    for (let i = 0; i < 200; i++) {
      const { slot, result } = drawResult(fields)
      expect(fields[slot]).toBe(result)
    }
  })
})

describe('Hjulet for den bedste buzzerlyd', () => {
  it('har syv felter uden minus, og Gratis gæt er den eneste fordel', () => {
    expect([...wheelFields('buzzer', [], true)].sort()).toEqual(['cheers', 'cheers', 'free', 'free', 'point', 'point', 'point2'])
    expect([...wheelFields('buzzer', [], false)].sort()).toEqual(['cheers', 'cheers', 'point', 'point', 'point2'])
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

it('Gratis gæt gælder kun det spørgsmål, det bliver brugt på', () => {
  const at = (questionId: string, answer: string | null = null) => ({ ...initialLive(), content: { kind: 'question', questionId, answer } as LiveContent })
  const p = spendPowerup(powerupsOf({ powerups: { free: 1 } }), 'free', at('a'), 'x')
  expect(p.free).toBe(0)
  expect(isShielded(p, at('a'))).toBe(true)
  expect(isShielded(p, at('b'))).toBe(false)
  // Er svaret allerede vist, gemmes det til det næste spørgsmål.
  expect(spendPowerup(powerupsOf({ powerups: { free: 1 } }), 'free', at('a', 'Svar'), 'x').shield).toBe('next')
})
