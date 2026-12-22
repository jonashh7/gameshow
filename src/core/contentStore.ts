import { create } from 'zustand'
import type { Content, Question, Round } from './content'
import { contentSchema } from './content'
import { supabase } from './supabase'
import * as remote from './sync/contentRemote'

/** Quizindhold (kun til hosten). Gemmes lokalt som backup og i Supabase, hvis det er sat op. */

const key = (showId: string) => `gameshow:${showId}:content`
const empty = (): Content => ({ rounds: [], questions: [] })

function loadLocal(showId: string): Content {
  try {
    const raw = localStorage.getItem(key(showId))
    if (!raw) return empty()
    const parsed = contentSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : empty()
  } catch {
    return empty()
  }
}

type ContentStore = {
  showId: string
  content: Content
  loading: boolean
  error: string | null
  load: (showId: string) => Promise<void>
  saveRounds: (rounds: Round[]) => void
  /** Opdaterer kun denne enhed. Bruges, når en anden host-enhed allerede har gemt ændringen. */
  mirrorRound: (round: Round) => void
  saveQuestions: (qs: Question[]) => void
  removeRound: (id: string) => void
  removeQuestion: (id: string) => void
  replace: (c: Content) => void
}

let queue: Promise<void> = Promise.resolve()

export const useContent = create<ContentStore>((set, get) => {
  const commit = (content: Content, write?: (db: NonNullable<typeof supabase>, showId: string) => Promise<void>) => {
    const showId = get().showId
    set({ content })
    try {
      localStorage.setItem(key(showId), JSON.stringify(content))
    } catch {
      /* ignore */
    }
    if (supabase && write) {
      const db = supabase
      queue = queue
        .then(() => write(db, showId))
        .then(() => set({ error: null }))
        .catch((e: Error) => set({ error: e.message }))
    }
  }

  return {
    showId: '',
    content: empty(),
    loading: false,
    error: null,

    load: async (showId) => {
      set({ showId, content: loadLocal(showId), loading: !!supabase, error: null })
      if (!supabase) return
      try {
        const c = await remote.fetchContent(supabase, showId)
        if (get().showId !== showId) return
        set({ content: c, loading: false })
        localStorage.setItem(key(showId), JSON.stringify(c))
      } catch (e) {
        set({ loading: false, error: (e as Error).message })
      }
    },

    saveRounds: (rounds) => {
      const c = get().content
      const byId = new Map(rounds.map((r) => [r.id, r]))
      const merged = [...c.rounds.filter((r) => !byId.has(r.id)), ...rounds].sort((a, b) => a.sort - b.sort)
      commit({ ...c, rounds: merged }, (db, id) => remote.upsertRounds(db, id, rounds))
    },

    mirrorRound: (round) => {
      const c = get().content
      commit({ ...c, rounds: c.rounds.map((r) => (r.id === round.id ? round : r)) })
    },

    saveQuestions: (qs) => {
      const c = get().content
      const byId = new Map(qs.map((q) => [q.id, q]))
      const merged = [...c.questions.filter((q) => !byId.has(q.id)), ...qs].sort((a, b) => a.sort - b.sort)
      commit({ ...c, questions: merged }, (db, id) => remote.upsertQuestions(db, id, qs))
    },

    removeRound: (id) => {
      const c = get().content
      commit(
        { rounds: c.rounds.filter((r) => r.id !== id), questions: c.questions.filter((q) => q.roundId !== id) },
        (db) => remote.deleteRound(db, id),
      )
    },

    removeQuestion: (id) => {
      const c = get().content
      commit({ ...c, questions: c.questions.filter((q) => q.id !== id) }, (db) => remote.deleteQuestion(db, id))
    },

    replace: (content) => commit(content, (db, id) => remote.replaceContent(db, id, content)),
  }
})

export const roundsSorted = (c: Content) => [...c.rounds].sort((a, b) => a.sort - b.sort)
export const questionsOf = (c: Content, roundId: string) =>
  c.questions.filter((q) => q.roundId === roundId).sort((a, b) => a.sort - b.sort)
