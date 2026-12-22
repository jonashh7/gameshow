import { expect, it } from 'vitest'
import { emptySnapshot } from '../types'
import { isCurrent } from './local'

it('afviser snapshots fra et vindue med en ældre version', () => {
  const s = emptySnapshot('x')
  expect(isCurrent(s)).toBe(true)
  const old: Partial<typeof s.live> = { ...s.live }
  delete old.wheel
  expect(isCurrent({ ...s, live: old as typeof s.live })).toBe(false)
})
