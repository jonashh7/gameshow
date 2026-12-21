import { describe, expect, it } from 'vitest'
import { publishQuestion, revealSteps, type Question, type Round } from './content'

const round: Round = {
  id: 'r',
  sort: 0,
  kind: 'sequence',
  title: 'R',
  subtitle: '',
  enabled: true,
  defaultPoints: 2,
  powerupsAllowed: true,
  config: {},
}
const q: Question = {
  id: 'q',
  roundId: 'r',
  sort: 0,
  prompt: 'Hvem?',
  media: { kind: 'image', url: 'x.jpg' },
  clues: ['a', 'b', 'c'],
  zoom: { start: 5, x: 10, y: 20 },
  answer: 'HEMMELIGT',
  notes: 'NOTE',
  points: null,
}

describe('publishQuestion', () => {
  it('never leaks answer, notes or unrevealed clues', () => {
    for (let step = 0; step <= revealSteps(q); step++) {
      const json = JSON.stringify(publishQuestion(q, round, { number: 1, total: 1, step, answered: false }))
      expect(json).not.toContain('HEMMELIGT')
      expect(json).not.toContain('NOTE')
    }
    const p1 = publishQuestion(q, round, { number: 1, total: 1, step: 1, answered: false })
    expect(p1.clues).toEqual(['a'])
  })

  it('reveals answer and fully zooms out when answered', () => {
    const p = publishQuestion(q, round, { number: 1, total: 1, step: 3, answered: true })
    expect(p.answer).toBe('HEMMELIGT')
    expect(p.zoom?.scale).toBe(1)
    expect(p.points).toBe(2)
  })

  it('zooms out gradually', () => {
    const scales = [0, 1, 2, 3].map((step) => publishQuestion(q, round, { number: 1, total: 1, step, answered: false }).zoom!.scale)
    expect(scales[0]).toBe(5)
    for (let i = 1; i < scales.length; i++) expect(scales[i]).toBeLessThan(scales[i - 1])
    expect(scales[3]).toBeGreaterThan(1)
  })
})
