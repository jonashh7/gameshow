import { useEffect } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { emptyHistory, track, type StepHistory } from '../../core/stepBack'
import { useShow } from '../../core/store'
import { usePrepared } from './prepared'

type Store = { showId: string; history: StepHistory }

/** Skridtene, "Tilbage" kan gå. Gemmes på enheden, så de overlever, at telefonen genindlæser siden. */
export const useStepHistory = create<Store>()(persist((): Store => ({ showId: '', history: emptyHistory() }), { name: 'gameshow:back' }))

/** Følger med i, hvad der er på skærmen, så længe kontrolpanelet er åbent. */
export function useStepTracker(showId: string) {
  useEffect(() => {
    if (useStepHistory.getState().showId !== showId) useStepHistory.setState({ showId, history: emptyHistory() })
    return useShow.subscribe(({ snapshot }, before) => {
      if (snapshot.showId !== showId || snapshot.live === before.snapshot.live) return
      const { history } = useStepHistory.getState()
      const next = track(history, snapshot.live, usePrepared.getState().questionId, Date.now())
      if (next !== history) useStepHistory.setState({ history: next })
    })
  }, [showId])
}
