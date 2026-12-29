const loaded = new Map<string, string>()

/** Henter en sang helt ind i hukommelsen, så den kan begynde med det samme og ikke afhænger af nettet undervejs. */
export async function loadSong(src: string) {
  if (loaded.has(src)) return
  const res = await fetch(src)
  if (res.ok) loaded.set(src, URL.createObjectURL(await res.blob()))
}

/** Sangen fra hukommelsen, eller fra nettet, hvis den ikke er hentet endnu. */
export const songUrl = (src: string) => loaded.get(src) ?? src
