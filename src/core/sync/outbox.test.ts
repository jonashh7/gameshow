import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { RemoteError } from './errors'
import { createOutbox } from './outbox'

beforeEach(() => {
  vi.useFakeTimers()
  const m = new Map<string, string>()
  vi.stubGlobal('localStorage', { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => m.set(k, v) })
  vi.stubGlobal('navigator', {})
})
afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

function setup() {
  const net = { up: true, sent: [] as string[], rejected: [] as string[] }
  const box = createOutbox<string>({
    name: 'test',
    send: async (_show, op) => {
      if (!net.up) throw new RemoteError('intet net', true)
      if (op === 'ulovlig') throw new RemoteError('nej', false)
      net.sent.push(op)
    },
    covers: (last, next) => last === 'live' && next === 'live',
    onChange: (_show, e) => e.rejected && net.rejected.push(e.rejected),
  })
  return { net, box }
}

describe('udbakke', () => {
  it('keeps changes while the net is down and sends them in order afterwards', async () => {
    const { net, box } = setup()
    net.up = false
    for (const op of ['a', 'b', 'c']) box.add('s', op)
    await vi.advanceTimersByTimeAsync(20_000)
    expect(net.sent).toEqual([])
    expect(box.pending('s')).toBe(3)
    net.up = true
    await vi.advanceTimersByTimeAsync(5000)
    expect(net.sent).toEqual(['a', 'b', 'c'])
    expect(box.pending('s')).toBe(0)
  })

  it('drops a change the database refuses, but still sends the rest', async () => {
    const { net, box } = setup()
    for (const op of ['a', 'ulovlig', 'b']) box.add('s', op)
    await vi.advanceTimersByTimeAsync(100)
    expect(net.sent).toEqual(['a', 'b'])
    expect(net.rejected).toEqual(['nej'])
  })

  it('merges repeated live updates without touching the one that may be on its way', async () => {
    const { net, box } = setup()
    net.up = false
    for (const op of ['live', 'live', 'live', 'point', 'live', 'live']) box.add('s', op)
    expect(box.pending('s')).toBe(4)
    expect(box.rev('s')).toBe(6)
    net.up = true
    await vi.advanceTimersByTimeAsync(5000)
    expect(net.sent).toEqual(['live', 'live', 'point', 'live'])
  })
})
