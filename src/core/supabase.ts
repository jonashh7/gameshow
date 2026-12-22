import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/** På dårligt wifi kan et kald hænge i minutter. Giv op efter 10 sekunder, så det kan prøves igen. Upload af filer må gerne tage tid. */
function fetchWithTimeout(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const target = input instanceof Request ? input.url : String(input)
  if (!target.includes('/rest/v1/') || init?.signal) return fetch(input, init)
  return fetch(input, { ...init, signal: AbortSignal.timeout(10_000) })
}

/**
 * null betyder "lokal tilstand": host og skærm synkroniserer kun mellem vinduer
 * i samme browser (BroadcastChannel + localStorage). Det virker uden internet.
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey, { global: { fetch: fetchWithTimeout } }) : null

export const isRemote = supabase !== null
