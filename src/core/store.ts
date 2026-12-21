import { create } from 'zustand'
import { reduce } from './reducer'
import { supabase } from './supabase'
import { loadLocal, openChannel, saveLocal } from './sync/local'
import { applyRemote, fetchSnapshot, subscribeRemote } from './sync/remote'
import { emptySnapshot, type Mutation, type Snapshot } from './types'

export type SyncStatus = 'local' | 'connecting' | 'online' | 'offline'

type ShowStore = {
  snapshot: Snapshot
  status: SyncStatus
  /** false når Supabase er sat op, men showet ikke er oprettet endnu. */
  showExists: boolean
  lastError: string | null
  connect: (showId: string) => () => void
  dispatch: (m: Mutation) => void
  refresh: () => Promise<void>
}

let publish: ((s: Snapshot) => void) | null = null
/** Antal skrivninger til Supabase, der ikke er færdige. Imens ignoreres hentede snapshots,
 * så skærmen ikke kortvarigt hopper tilbage til en ældre tilstand. */
let pendingWrites = 0
/** Skrivninger køres i rækkefølge, så f.eks. et nyt hold findes, før det får point. */
let writeQueue: Promise<void> = Promise.resolve()

export const useShow = create<ShowStore>((set, get) => {
  const accept = (s: Snapshot) => {
    set({ snapshot: s })
    saveLocal(s)
  }

  const refresh = async () => {
    if (!supabase) return
    const showId = get().snapshot.showId
    try {
      const s = await fetchSnapshot(supabase, showId)
      if (get().snapshot.showId !== showId || pendingWrites > 0) return
      if (s) {
        accept(s)
        publish?.(s)
        set({ showExists: true, lastError: null })
      } else {
        set({ showExists: false })
      }
    } catch (e) {
      set({ status: 'offline', lastError: (e as Error).message })
    }
  }

  return {
    snapshot: emptySnapshot(''),
    status: supabase ? 'connecting' : 'local',
    showExists: true,
    lastError: null,
    refresh,

    connect: (showId) => {
      set({ snapshot: loadLocal(showId) ?? emptySnapshot(showId), showExists: true, lastError: null })

      const channel = openChannel(
        showId,
        (s) => accept(s),
        // Et nyt vindue siger hej: send det seneste, vi har.
        () => channel.publish(get().snapshot),
      )
      publish = channel.publish
      channel.hello()

      let unsubRemote = () => {}
      if (supabase) {
        set({ status: 'connecting' })
        unsubRemote = subscribeRemote(supabase, showId, refresh, (ok) => set({ status: ok ? 'online' : 'offline' }))
        void refresh()
      }

      return () => {
        unsubRemote()
        channel.close()
        publish = null
      }
    },

    dispatch: (m) => {
      const next = reduce(get().snapshot, m)
      accept(next)
      publish?.(next)
      if (supabase) {
        pendingWrites++
        const db = supabase
        writeQueue = writeQueue
          .then(() => applyRemote(db, m, next))
          .then(() => set({ lastError: null }))
          .catch((e: Error) => set({ lastError: e.message }))
          .finally(() => {
            pendingWrites--
            if (pendingWrites === 0) void refresh()
          })
      }
    },
  }
})
