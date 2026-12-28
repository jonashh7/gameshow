import { useEffect, useState } from 'react'
import { INTRO_SECONDS } from './music'

/** Sand, når en sang på så mange sekunder er slut. */
export function useSongOver(startedAt: number | null, seconds: number) {
  const [overFor, setOverFor] = useState<number | null>(null)
  useEffect(() => {
    if (startedAt === null) return
    const timer = setTimeout(() => setOverFor(startedAt), Math.max(0, startedAt + seconds * 1000 - Date.now()))
    return () => clearTimeout(timer)
  }, [startedAt, seconds])
  return startedAt !== null && overFor === startedAt
}

/** Sand, når introsangen er slut, og slutbilledet har stået et øjeblik. Så viser skærmen spillepladen af sig selv. */
export const useIntroOver = (startedAt: number | null) => useSongOver(startedAt, INTRO_SECONDS + 4)
