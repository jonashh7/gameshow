import { useCallback, useEffect, useRef, useState } from 'react'
import { fetchActiveShow, readActiveShow } from './shows'
import { supabase } from './supabase'

const POLL_MS = 4000

/**
 * Den aktive quiz, også når den skiftes fra en anden enhed, mens siden er åben.
 * Skiftes den herfra, gælder det med det samme. Svarer databasen ikke, bliver siden ved den quiz, den allerede viser.
 */
export function useActiveShow() {
  const [active, setActive] = useState<string | null>(null)
  /** Tæller op ved hvert skift, så et svar, der var på vej imens, ikke skifter tilbage. */
  const changes = useRef(0)
  const change = useCallback((id: string) => {
    changes.current++
    setActive(id)
  }, [])
  useEffect(() => {
    let gone = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const ask = async (answer: Promise<string | null>) => {
      const before = changes.current
      const id = await answer
      if (gone) return
      if (id && before === changes.current) setActive(id)
      const db = supabase
      if (db) timer = setTimeout(() => void ask(readActiveShow(db)), POLL_MS)
    }
    void ask(fetchActiveShow(supabase))
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [])
  return [active, change] as const
}
