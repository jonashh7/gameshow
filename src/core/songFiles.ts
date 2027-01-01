import { useEffect, useState } from 'react'

/**
 * Sangfiler, der kun ligger i browseren på denne computer (IndexedDB). De sendes aldrig nogen steder hen.
 * Kontrolpanel og skærm i samme browser deler dem. Nøglen er spørgsmålets id.
 */

const STORE = 'songs'
const CHANNEL = 'gameshow:songs'
/** Svarer browserens lager ikke inden da, bruges YouTube. */
const LOAD_TIMEOUT_MS = 2000

type Song = { name: string; file: Blob }

let db: Promise<IDBDatabase> | null = null

const done = <T>(req: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(req.error)
  })

function open() {
  if (!db) {
    const req = indexedDB.open('gameshow-songs', 1)
    req.onupgradeneeded = () => void req.result.createObjectStore(STORE)
    db = done(req)
    db.catch(() => (db = null))
  }
  return db
}

/** Skriver det hele eller intet, og er først færdig, når det er gemt. */
async function write(change: (store: IDBObjectStore) => void) {
  const tx = (await open()).transaction(STORE, 'readwrite')
  await new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve()
    tx.onerror = tx.onabort = () => reject(tx.error)
    change(tx.objectStore(STORE))
  })
  // En BroadcastChannel hører ikke sine egne beskeder, så der sendes fra en ny.
  const ch = new BroadcastChannel(CHANNEL)
  ch.postMessage('changed')
  ch.close()
}

export async function saveSongs(songs: { questionId: string; file: File }[]) {
  await write((store) => songs.forEach((s) => store.put({ name: s.file.name, file: s.file } satisfies Song, s.questionId)))
}

/** En kopieret quiz får nye spørgsmål. Sangfilerne på denne computer følger med over. */
export async function copySongs(ids: [from: string, to: string][]) {
  const store = (await open()).transaction(STORE).objectStore(STORE)
  const songs = await Promise.all(ids.map(async ([from, to]) => [to, await done<Song | undefined>(store.get(from))] as const))
  const found = songs.filter((s): s is [string, Song] => s[1] !== undefined)
  if (found.length) await write((st) => found.forEach(([to, song]) => st.put(song, to)))
}

export const removeSong = (questionId: string) => write((store) => store.delete(questionId))

/** Beder browseren om aldrig selv at rydde op i filerne. Svaret er nej, hvis den ikke vil love det. */
export async function keepSongs(): Promise<boolean> {
  try {
    return (await navigator.storage.persisted()) || (await navigator.storage.persist())
  } catch {
    return false
  }
}

const getSong = async (id: string): Promise<Song | undefined> => done((await open()).transaction(STORE).objectStore(STORE).get(id))

async function songNames(): Promise<Record<string, string>> {
  const store = (await open()).transaction(STORE).objectStore(STORE)
  const [keys, songs] = await Promise.all([done(store.getAllKeys()), done<Song[]>(store.getAll())])
  return Object.fromEntries(keys.map((k, i) => [String(k), songs[i].name]))
}

function onChange(run: () => void) {
  const ch = new BroadcastChannel(CHANNEL)
  ch.onmessage = run
  return () => ch.close()
}

/** Filnavnene pr. spørgsmål. null = ikke læst endnu. */
export function useSongNames(): Record<string, string> | null {
  const [names, setNames] = useState<Record<string, string> | null>(null)
  useEffect(() => {
    const read = () => void songNames().then(setNames, () => setNames({}))
    read()
    return onChange(read)
  }, [])
  return names
}

/** Adressen på sangens fil. undefined = leder stadig. null = ingen fil på denne computer. */
export function useSongUrl(questionId: string | null): string | null | undefined {
  const [found, setFound] = useState<{ id: string; url: string | null }>()
  useEffect(() => {
    if (!questionId) return
    let gone = false
    let url: string | null = null
    const read = () =>
      void getSong(questionId)
        .catch(() => undefined)
        .then((song) => {
          if (gone) return
          clearTimeout(giveUp)
          if (url) URL.revokeObjectURL(url)
          url = song ? URL.createObjectURL(song.file) : null
          setFound({ id: questionId, url })
        })
    const giveUp = setTimeout(() => setFound({ id: questionId, url: null }), LOAD_TIMEOUT_MS)
    read()
    const stop = onChange(read)
    return () => {
      gone = true
      clearTimeout(giveUp)
      stop()
      if (url) URL.revokeObjectURL(url)
    }
  }, [questionId])
  if (!questionId) return null
  return found?.id === questionId ? found.url : undefined
}
