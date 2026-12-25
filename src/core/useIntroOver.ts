import { useEffect, useState } from 'react'
import { INTRO_SECONDS } from './music'

/** Sand, når introsangen er slut, og slutbilledet har stået et øjeblik. Så viser skærmen spillepladen af sig selv. */
export function useIntroOver(startedAt: number | null) {
  const [overFor, setOverFor] = useState<number | null>(null)
  useEffect(() => {
    if (startedAt === null) return
    const timer = setTimeout(() => setOverFor(startedAt), Math.max(0, startedAt + (INTRO_SECONDS + 4) * 1000 - Date.now()))
    return () => clearTimeout(timer)
  }, [startedAt])
  return startedAt !== null && overFor === startedAt
}
