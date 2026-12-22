import { RemoteError } from './errors'

/**
 * Udbakke: ændringer, der ikke er nået frem til databasen endnu. De sendes i rækkefølge og
 * bliver liggende i browseren, til de er sendt, også hvis nettet ryger, eller siden genindlæses.
 * Alle vinduer i samme browser deler udbakken.
 */

type Entry<T> = { id: string; op: T }
/** `rev` stiger, hver gang noget lægges i. */
type Box<T> = { rev: number; entries: Entry<T>[] }

const RETRY_MS = 4000

type Options<T> = {
  name: string
  send: (showId: string, op: T) => Promise<void>
  /** Kan den nye ændring undværes, fordi `last` alligevel sender den nyeste tilstand? */
  covers?: (last: T, next: T) => boolean
  onChange: (showId: string, e: { pending: number; offline: boolean; rejected?: string }) => void
}

export function createOutbox<T>({ name, send, covers, onChange }: Options<T>) {
  const key = (showId: string) => `gameshow:${showId}:${name}`
  /** Bruges kun, hvis browserens lager er fuldt eller blokeret. */
  const memory = new Map<string, Box<T>>()
  const running = new Set<string>()
  const timers = new Map<string, ReturnType<typeof setTimeout>>()

  const read = (showId: string): Box<T> => {
    const m = memory.get(showId)
    if (m) return m
    try {
      const box = JSON.parse(localStorage.getItem(key(showId)) ?? 'null') as Box<T> | null
      if (box && Array.isArray(box.entries)) return box
    } catch {
      /* ulæselig: begynd forfra */
    }
    return { rev: 0, entries: [] }
  }
  const write = (showId: string, box: Box<T>) => {
    try {
      localStorage.setItem(key(showId), JSON.stringify(box))
      memory.delete(showId)
    } catch {
      memory.set(showId, box)
    }
  }
  const pending = (showId: string) => read(showId).entries.length
  const remove = (showId: string, id: string) => {
    const box = read(showId)
    write(showId, { ...box, entries: box.entries.filter((e) => e.id !== id) })
  }

  /** Returnerer false, hvis nettet svigtede undervejs. */
  const drain = async (showId: string): Promise<boolean> => {
    for (let e = read(showId).entries[0]; e; e = read(showId).entries[0]) {
      try {
        await send(showId, e.op)
        remove(showId, e.id)
        onChange(showId, { pending: pending(showId), offline: false })
      } catch (err) {
        if (!(err instanceof RemoteError) || err.retry) {
          onChange(showId, { pending: pending(showId), offline: true })
          return false
        }
        // Databasen sagde nej. Det hjælper ikke at prøve igen, og resten skal ikke vente på den.
        remove(showId, e.id)
        onChange(showId, { pending: pending(showId), offline: false, rejected: err.message })
      }
    }
    return true
  }

  /** Sender alt, der venter. Går det ikke, prøves der igen, til det lykkes. */
  const flush = async (showId: string): Promise<void> => {
    if (running.has(showId) || pending(showId) === 0) return
    running.add(showId)
    clearTimeout(timers.get(showId))
    let done = false
    try {
      // Kun ét vindue ad gangen sender, så intet sendes to gange.
      done = navigator.locks ? await navigator.locks.request(key(showId), () => drain(showId)) : await drain(showId)
    } finally {
      running.delete(showId)
      if (!done || pending(showId) > 0) timers.set(showId, setTimeout(() => void flush(showId), done ? 0 : RETRY_MS))
    }
  }

  return {
    pending,
    rev: (showId: string) => read(showId).rev,
    flush,
    add(showId: string, op: T) {
      const { rev, entries } = read(showId)
      // Den forreste kan være på vej af sted, så den tæller ikke med.
      const last = entries.length > 1 ? entries[entries.length - 1] : undefined
      const covered = last && covers?.(last.op, op)
      write(showId, { rev: rev + 1, entries: covered ? entries : [...entries, { id: crypto.randomUUID(), op }] })
      onChange(showId, { pending: pending(showId), offline: false })
      void flush(showId)
    },
  }
}
