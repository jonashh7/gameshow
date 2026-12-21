import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Det hosten har "forberedt" på denne enhed. Påvirker ikke skærmen, før det sendes. */
type Prepared = {
  roundId: string | null
  questionId: string | null
  select: (roundId: string | null, questionId: string | null) => void
}

export const usePrepared = create<Prepared>()(
  persist(
    (set) => ({
      roundId: null,
      questionId: null,
      select: (roundId, questionId) => set({ roundId, questionId }),
    }),
    { name: 'gameshow:prepared' },
  ),
)
