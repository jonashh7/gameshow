import type { SupabaseClient } from '@supabase/supabase-js'
import { expect, it } from 'vitest'
import { privateVideoLink } from './privateVideo'

const db = (createSignedUrl: () => Promise<unknown>) => ({ storage: { from: () => ({ createSignedUrl }) } }) as unknown as SupabaseClient

it('giver linket, når videoen findes', async () => {
  expect(await privateVideoLink(db(async () => ({ data: { signedUrl: 'https://x/v' }, error: null })), 's', 'finale')).toBe('https://x/v')
})

it('giver null, når videoen mangler, nettet fejler eller hænger', async () => {
  expect(await privateVideoLink(db(async () => ({ data: null, error: { message: 'Object not found' } })), 's', 'finale')).toBeNull()
  expect(await privateVideoLink(db(() => Promise.reject(new Error('net'))), 's', 'finale')).toBeNull()
  expect(await privateVideoLink(db(() => new Promise(() => {})), 's', 'finale', 10)).toBeNull()
})
