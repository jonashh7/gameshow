import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

/**
 * null betyder "lokal tilstand": host og skærm synkroniserer kun mellem vinduer
 * i samme browser (BroadcastChannel + localStorage). Det virker uden internet.
 */
export const supabase: SupabaseClient | null = url && anonKey ? createClient(url, anonKey) : null

export const isRemote = supabase !== null
