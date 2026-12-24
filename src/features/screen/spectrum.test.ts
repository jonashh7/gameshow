import { expect, it } from 'vitest'
import { barEdges, createBars } from './spectrum'

it('giver hver bjælke sit eget stykke af lyden', () => {
  const edges = barEdges(24, 2048, 48000)
  expect(edges).toHaveLength(25)
  for (let i = 1; i < edges.length; i++) expect(edges[i]).toBeGreaterThan(edges[i - 1])
  expect(edges[24]).toBeLessThanOrEqual(2048)
})

it('bas løfter bjælkerne til venstre, og stilhed sænker dem igen', () => {
  const next = createBars(24, 2048, 48000)
  const bass = new Uint8Array(2048).fill(200, 0, 8)
  const up = [...next(bass)]
  expect(up[0]).toBeGreaterThan(0.9)
  expect(up[20]).toBe(0)
  const silence = new Uint8Array(2048)
  for (let i = 0; i < 40; i++) next(silence)
  expect(next(silence)[0]).toBeLessThan(0.01)
})
