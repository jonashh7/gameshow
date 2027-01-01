import { create } from 'zustand'
import type { Content, Question, Round } from './content'
import { contentSchema } from './content'
import { supabase } from './supabase'
import * as remote from './sync/contentRemote'
import { createOutbox } from './sync/outbox'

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
  /** En låst quiz kan læses, men ikke rettes. */
  locked: boolean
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

/** En ændring på vej til databasen. */
type Op =
  | { type: 'rounds'; rounds: Round[] }
  | { type: 'questions'; questions: Question[] }
  | { type: 'removeRound'; id: string }
  | { type: 'removeQuestion'; id: string }
  | { type: 'replace'; content: Content }

async function send(showId: string, op: Op) {
  if (!supabase) return
  switch (op.type) {
    case 'rounds':
      return remote.upsertRounds(supabase, showId, op.rounds)
    case 'questions':
      return remote.upsertQuestions(supabase, showId, op.questions)
    case 'removeRound':
      return remote.deleteRound(supabase, op.id)
    case 'removeQuestion':
      return remote.deleteQuestion(supabase, op.id)
    case 'replace':
      return remote.replaceContent(supabase, showId, op.content)
  }
}

export const useContent = create<ContentStore>((set, get) => {
  const outbox = createOutbox<Op>({
    name: 'indhold-udbakke',
    send,
    onChange: (showId, { rejected }) => {
      if (rejected !== undefined && get().showId === showId) set({ error: rejected })
    },
  })

  const commit = (content: Content, op?: Op) => {
    if (get().locked) return
    const showId = get().showId
    set({ content })
    try {
      localStorage.setItem(key(showId), JSON.stringify(content))
    } catch {
      /* ignore */
    }
    if (supabase && op) {
      set({ error: null })
      outbox.add(showId, op)
    }
  }

  return {
    showId: '',
    content: empty(),
    locked: false,
    loading: false,
    error: null,

    load: async (showId) => {
      set({ showId, content: loadLocal(showId), locked: false, loading: !!supabase, error: null })
      if (!supabase) return
      try {
        await outbox.flush(showId)
        const rev = outbox.rev(showId)
        const { locked, ...c } = await remote.fetchContent(supabase, showId)
        if (get().showId !== showId) return
        set({ locked })
        // Er der ændringer, databasen ikke har fået, er det denne enheds udgave, der gælder.
        if (outbox.pending(showId) > 0 || outbox.rev(showId) !== rev) return set({ loading: false })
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
      commit({ ...c, rounds: merged }, { type: 'rounds', rounds })
    },

    mirrorRound: (round) => {
      const c = get().content
      commit({ ...c, rounds: c.rounds.map((r) => (r.id === round.id ? round : r)) })
    },

    saveQuestions: (qs) => {
      const c = get().content
      const byId = new Map(qs.map((q) => [q.id, q]))
      const merged = [...c.questions.filter((q) => !byId.has(q.id)), ...qs].sort((a, b) => a.sort - b.sort)
      commit({ ...c, questions: merged }, { type: 'questions', questions: qs })
    },

    removeRound: (id) => {
      const c = get().content
      commit(
        { rounds: c.rounds.filter((r) => r.id !== id), questions: c.questions.filter((q) => q.roundId !== id) },
        { type: 'removeRound', id },
      )
    },

    removeQuestion: (id) => {
      const c = get().content
      commit({ ...c, questions: c.questions.filter((q) => q.id !== id) }, { type: 'removeQuestion', id })
    },

    replace: (content) => commit(content, { type: 'replace', content }),
  }
})

export const roundsSorted = (c: Content) => [...c.rounds].sort((a, b) => a.sort - b.sort)
export const questionsOf = (c: Content, roundId: string) =>
  c.questions.filter((q) => q.roundId === roundId).sort((a, b) => a.sort - b.sort)
