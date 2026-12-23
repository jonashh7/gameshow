/**
 * Introvideoer, der ikke må kunne ses af andre, ligger krypteret i public/<navn>/video.bin
 * (12 bytes IV + AES-GCM, lavet med scripts/seal-video.mjs). Nøglen står i rundens config.videoKey,
 * som kun showets ejer kan læse, og sendes først til skærmen, når introen starter.
 */
const loading = new Map<string, Promise<ArrayBuffer>>()

/** Henter filen, så den ligger klar på skærmen, før den skal bruges. */
export function loadSealed(name: string): Promise<ArrayBuffer> {
  const known = loading.get(name)
  if (known) return known
  const file = fetch(`${import.meta.env.BASE_URL}${name}/video.bin`).then((r) => {
    if (!r.ok) throw new Error(`Videoen kunne ikke hentes (${r.status})`)
    return r.arrayBuffer()
  })
  loading.set(name, file)
  file.catch(() => loading.delete(name)) // prøv igen næste gang
  return file
}

export async function unseal(file: ArrayBuffer, key: string): Promise<ArrayBuffer> {
  const raw = Uint8Array.from(atob(key), (c) => c.charCodeAt(0))
  const aes = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt'])
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(file, 0, 12) }, aes, new Uint8Array(file, 12))
}
