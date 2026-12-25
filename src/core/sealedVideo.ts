/**
 * Introvideoer, der ikke må kunne ses af andre, ligger krypteret i public/<navn>/video.bin.
 * Slutbilledet, der kører i ring bagefter, ligger i loop.bin med samme nøgle.
 * Formatet er 12 bytes IV + AES-GCM, lavet med scripts/seal-video.mjs. Nøglen står i rundens config.videoKey,
 * som kun showets ejer kan læse, og sendes først til skærmen, når introen starter.
 */
const loading = new Map<string, Promise<ArrayBuffer>>()

/** Henter filen, så den ligger klar på skærmen, før den skal bruges. */
export function loadSealed(name: string, part: 'video' | 'loop' = 'video'): Promise<ArrayBuffer> {
  const path = `${name}/${part}.bin`
  const known = loading.get(path)
  if (known) return known
  const file = fetch(`${import.meta.env.BASE_URL}${path}`).then((r) => {
    if (!r.ok) throw new Error(`Videoen kunne ikke hentes (${r.status})`)
    return r.arrayBuffer()
  })
  loading.set(path, file)
  file.catch(() => loading.delete(path)) // prøv igen næste gang
  return file
}

export async function unseal(file: ArrayBuffer, key: string): Promise<ArrayBuffer> {
  const raw = Uint8Array.from(atob(key), (c) => c.charCodeAt(0))
  const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(file, 0, 12) }, aes, new Uint8Array(file, 12))
}
