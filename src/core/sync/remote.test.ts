import type { SupabaseClient } from '@supabase/supabase-js'
import { describe, expect, it } from 'vitest'
import { emptySnapshot, initialLive } from '../types'
import { initialWheel } from '../wheel'
import { applyRemote, fetchChanged } from './remote'

/** En database med kun live_state, der husker den seneste række. */
function fakeDb(row: Record<string, unknown> | null = null) {
  const db = {
    row,
    from: () => ({
      upsert: async (r: Record<string, unknown>) => {
        db.row = JSON.parse(JSON.stringify(r)) as Record<string, unknown>
        return { data: null, error: null }
      },
      select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: db.row, error: null }) }) }),
    }),
  }
  return db
}
const read = async (db: ReturnType<typeof fakeDb>) => (await fetchChanged(db as unknown as SupabaseClient, 'x', new Set(['live_state']))).live

describe('live-tilstanden i databasen', () => {
  it('kommer uændret tilbage, også forbryderfotoet og champagnen, der ligger sammen med hjulet', async () => {
    const db = fakeDb()
    const live = { ...initialLive(), isLive: true, suspect: 'rød', corksAt: 123_000, version: 7 }
    await applyRemote(db as unknown as SupabaseClient, { type: 'live.set', patch: {} }, { ...emptySnapshot('x'), live })
    expect(await read(db)).toEqual(live)
  })
  it('kan læse en række fra før, felterne fandtes', async () => {
    const db = fakeDb()
    await applyRemote(db as unknown as SupabaseClient, { type: 'live.set', patch: {} }, emptySnapshot('x'))
    db.row!.wheel = initialWheel()
    expect(await read(db)).toMatchObject({ suspect: null, corksAt: null, wheel: initialWheel() })
  })
})
