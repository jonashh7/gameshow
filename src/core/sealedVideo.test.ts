import { expect, it } from 'vitest'
import { unseal } from './sealedVideo'

it('åbner en krypteret video med den rigtige nøgle og kun den', async () => {
  const raw = crypto.getRandomValues(new Uint8Array(32))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt'])
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aes, new TextEncoder().encode('en video'))
  const file = await new Blob([iv, body]).arrayBuffer() // samme format som scripts/seal-video.mjs

  expect(new TextDecoder().decode(await unseal(file, btoa(String.fromCharCode(...raw))))).toBe('en video')
  await expect(unseal(file, btoa('x'.repeat(32)))).rejects.toThrow()
})
