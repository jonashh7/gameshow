import { useSyncExternalStore } from 'react'

/** Passer enhedens skærm på forespørgslen lige nu? Følger med, når en iPad vendes. */
export function useMedia(query: string): boolean {
  return useSyncExternalStore(
    (changed) => {
      const m = window.matchMedia(query)
      m.addEventListener('change', changed)
      return () => m.removeEventListener('change', changed)
    },
    () => window.matchMedia(query).matches,
  )
}
