import { describe, expect, it } from 'vitest'
import { noteSections } from './notes'

describe('noteSections', () => {
  it('splits headings and points', () => {
    expect(noteSections('# Ledetråde\n- Et\n- To\n\n# Bagefter\nTre')).toEqual([
      { title: 'Ledetråde', items: ['Et', 'To'] },
      { title: 'Bagefter', items: ['Tre'] },
    ])
  })
  it('leaves ordinary notes alone', () => {
    expect(noteSections('')).toEqual([])
    expect(noteSections('Bare en note.\nMed to linjer')).toEqual([])
    expect(noteSections('Tekst først\n# Overskrift\n- Et')).toEqual([])
  })
  it('drops empty sections', () => {
    expect(noteSections('# Tom\n# Fyldt\n- Et')).toEqual([{ title: 'Fyldt', items: ['Et'] }])
  })
})
