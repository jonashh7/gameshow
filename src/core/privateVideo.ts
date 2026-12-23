import type { SupabaseClient } from '@supabase/supabase-js'

/** Introvideoer, der ikke må ligge på hjemmesiden. Kun showets ejer kan hente dem (se migration 0014). */
const BUCKET = 'privat'
/** Linket ligger i live_state, som alle kan læse, så det skal udløbe kort efter videoen. */
const LINK_SECONDS = 300
/** Så længe må kontrolpanelet vente på linket, før den tegnede version spilles i stedet. */
const LINK_WAIT_MS = 2500

const pathOf = (showId: string, name: string) => `${showId}/${name}`

export async function hasPrivateVideo(db: SupabaseClient, showId: string, name: string): Promise<boolean> {
  const { data, error } = await db.storage.from(BUCKET).list(showId, { search: name })
  if (error) throw new Error(error.message)
  return data.some((f) => f.name === name)
}

export async function uploadPrivateVideo(db: SupabaseClient, showId: string, name: string, file: File): Promise<void> {
  const { error } = await db.storage.from(BUCKET).upload(pathOf(showId, name), file, { contentType: file.type, upsert: true })
  if (error) throw new Error(error.message)
}

export async function removePrivateVideo(db: SupabaseClient, showId: string, name: string): Promise<void> {
  const { error } = await db.storage.from(BUCKET).remove([pathOf(showId, name)])
  if (error) throw new Error(error.message)
}

/** Et kortvarigt link til videoen, eller null hvis den ikke findes, eller nettet er for langsomt. */
export async function privateVideoLink(db: SupabaseClient, showId: string, name: string, waitMs = LINK_WAIT_MS): Promise<string | null> {
  const link = db.storage
    .from(BUCKET)
    .createSignedUrl(pathOf(showId, name), LINK_SECONDS)
    .then(
      ({ data }) => data?.signedUrl ?? null,
      () => null,
    )
  return Promise.race([link, new Promise<null>((done) => setTimeout(() => done(null), waitMs))])
}
