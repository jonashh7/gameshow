import { create } from 'zustand'
import { reduce } from './reducer'
import { supabase } from './supabase'
import { RemoteError } from './sync/errors'
import { loadLocal, openChannel, saveLocal } from './sync/local'
import { createOutbox } from './sync/outbox'
import { applyRemote, fetchChanged, fetchSnapshot, subscribeRemote, type LiveTable } from './sync/remote'
import { emptySnapshot, type Mutation, type Snapshot } from './types'

export type SyncStatus = 'local' | 'connecting' | 'online' | 'offline'

type ShowStore = {
  snapshot: Snapshot
  status: SyncStatus
  /** false når Supabase er sat op, men showet ikke er oprettet endnu. */
  showExists: boolean
  lastError: string | null
  /** Ændringer, der venter på at komme i databasen. */
  pending: number
  connect: (showId: string) => () => void
  dispatch: (m: Mutation) => void
  refresh: () => Promise<void>
}

let publish: ((s: Snapshot) => void) | null = null
/** Er vi koblet på databasens live-opdateringer? */
let joined = false

export const useShow = create<ShowStore>((set, get) => {
  const accept = (s: Snapshot) => {
    set({ snapshot: s })
    saveLocal(s)
  }

  let hideError: ReturnType<typeof setTimeout> | undefined
  const outbox = createOutbox<Mutation>({
    name: 'udbakke',
    send: (showId, m) => {
      const { snapshot } = get()
      if (!supabase || snapshot.showId !== showId) throw new RemoteError('Showet er ikke åbent', true)
      return applyRemote(supabase, m, snapshot)
    },
    // live.set sender altid hele den nyeste live-tilstand, så én i kø er nok.
    covers: (last, next) => last.type === 'live.set' && next.type === 'live.set',
    onChange: (showId, { pending, offline, rejected }) => {
      if (get().snapshot.showId !== showId) return
      set({ pending })
      if (rejected !== undefined) {
        // Bliver stående lidt, også selvom hosten trykker videre.
        set({ lastError: rejected })
        clearTimeout(hideError)
        hideError = setTimeout(() => set({ lastError: null }), 15_000)
      }
      if (offline) set({ status: 'offline' })
      else if (pending === 0) {
        // Koblet på live-opdateringer får vi selv besked om det, vi lige har skrevet.
        // Ellers, eller hvis noget blev afvist, hentes det hele.
        if (!joined || rejected !== undefined || get().status === 'offline') void refresh()
        else void pull(new Set())
      }
    },
  })

  let retry: ReturnType<typeof setTimeout> | undefined
  /** Ændret i databasen, men ikke hentet endnu. */
  let stale: Set<LiveTable> | 'all' = 'all'
  const markStale = (t: ReadonlySet<LiveTable> | 'all') => {
    stale = t === 'all' || stale === 'all' ? 'all' : new Set([...stale, ...t])
  }

  /** Henter, til der ikke er mere nyt. Har vi selv ændringer, databasen ikke kender endnu, sendes de først. */
  const pullAll = async () => {
    while (supabase && (stale === 'all' || stale.size > 0)) {
      const showId = get().snapshot.showId
      if (outbox.pending(showId) > 0) {
        await outbox.flush(showId)
        if (outbox.pending(showId) > 0) return
      }
      const rev = outbox.rev(showId)
      const want = stale
      stale = new Set()
      clearTimeout(retry)
      try {
        const s = want === 'all' ? await fetchSnapshot(supabase, showId) : await fetchChanged(supabase, showId, want)
        if (get().snapshot.showId !== showId) {
          stale = 'all'
          continue
        }
        // Blev der trykket på noget imens, er det hentede allerede forældet.
        if (outbox.rev(showId) !== rev) {
          markStale(want)
          continue
        }
        set({ status: joined ? 'online' : 'connecting', showExists: s !== null })
        if (s) {
          accept({ ...get().snapshot, ...s })
          publish?.(get().snapshot)
        }
      } catch {
        stale = 'all'
        set({ status: 'offline' })
        retry = setTimeout(() => void pull('all'), 5000)
        return
      }
    }
  }

  let pulling: Promise<void> | null = null
  /** Kun én hentning ad gangen, så et gammelt svar ikke kan lande oven på et nyere. */
  const pull = (changed: ReadonlySet<LiveTable> | 'all'): Promise<void> => {
    markStale(changed)
    pulling ??= pullAll().finally(() => {
      pulling = null
    })
    return pulling
  }
  const refresh = () => pull('all')

  return {
    snapshot: emptySnapshot(''),
    status: supabase ? 'connecting' : 'local',
    showExists: true,
    lastError: null,
    pending: 0,
    refresh,

    connect: (showId) => {
      set({ snapshot: loadLocal(showId) ?? emptySnapshot(showId), showExists: true, lastError: null, pending: outbox.pending(showId) })

      const channel = openChannel(
        showId,
        (s) => accept(s),
        // Et nyt vindue siger hej: send det seneste, vi har.
        () => channel.publish(get().snapshot),
      )
      publish = channel.publish
      channel.hello()

      let disconnect = () => {}
      if (supabase) {
        set({ status: 'connecting' })
        joined = false
        stale = 'all'
        const unsubRemote = subscribeRemote(supabase, showId, (changed) => void pull(changed), (ok) => {
          joined = ok
          if (!ok) set({ status: 'offline' })
        })
        const onOnline = () => void refresh()
        window.addEventListener('online', onOnline)
        // En telefon lukker forbindelsen, når den låses. Hent det nyeste, så snart den er fremme igen.
        const onVisible = () => {
          if (document.visibilityState === 'visible') void refresh()
        }
        document.addEventListener('visibilitychange', onVisible)
        void refresh()
        disconnect = () => {
          unsubRemote()
          window.removeEventListener('online', onOnline)
          document.removeEventListener('visibilitychange', onVisible)
          clearTimeout(retry)
        }
      }

      return () => {
        disconnect()
        channel.close()
        publish = null
      }
    },

    dispatch: (m) => {
      if (get().snapshot.locked) return
      const next = reduce(get().snapshot, m)
      accept(next)
      publish?.(next)
      if (!supabase) return
      outbox.add(next.showId, m.type === 'live.set' ? { type: 'live.set', patch: {} } : m)
    },
  }
})
