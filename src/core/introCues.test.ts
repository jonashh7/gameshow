import { describe, expect, it } from 'vitest'
import { DEFAULT_CUES, resolveCues } from './introCues'

describe('resolveCues', () => {
  it('giver standardtider uden gemte tider', () => expect(resolveCues(null)).toEqual(DEFAULT_CUES))
  it('lægger holdene lige efter "3", når de gemte tider er fra før det stikord', () =>
    expect(resolveCues({ c3: 17.19, go: 19.7 }).teams).toBe(17.54))
  it('sender aldrig holdene ind efter "Go!"', () => expect(resolveCues({ c3: 17.19, go: 17.3 }).teams).toBe(17.3))
  it('bruger en gemt tid', () => expect(resolveCues({ c3: 17, go: 19, teams: 18 }).teams).toBe(18))
})
