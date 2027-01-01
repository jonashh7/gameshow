import { useEffect, useState } from 'react'
import { fetchActiveShow, readActiveShow } from './shows'
import { supabase } from './supabase'

const POLL_MS = 4000

/**
 * Den aktive quiz, også når den skiftes fra en anden enhed, mens siden er åben.
 * Svarer databasen ikke, bliver siden ved den quiz, den allerede viser.
 */
export function useActiveShow() {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    let gone = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const follow = (id: string | null) => {
      if (gone) return
      if (id) setActive(id)
      const db = supabase
      if (db) timer = setTimeout(() => void readActiveShow(db).then(follow), POLL_MS)
    }
    void fetchActiveShow(supabase).then(follow)
    return () => {
      gone = true
      clearTimeout(timer)
    }
  }, [])
  return [active, setActive] as const
}
