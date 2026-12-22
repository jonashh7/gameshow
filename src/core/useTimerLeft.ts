import { useEffect, useRef, useState } from 'react'
import { timerLeft, type LiveTimer } from './content'

/** 60000 → "1:00", 9400 → "0:10". Rundes op, så nul først vises, når tiden er gået. */
export function formatTimer(ms: number): string {
  const s = Math.ceil(ms / 1000)
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}

/**
 * Tid tilbage i ms, opdateret løbende.
 * Ser enheden selv uret blive startet, tæller den fra modtagelsen. Så gør det intet, at
 * telefonens og laptoppens ure går forskelligt. Efter genindlæsning bruges hostens tidspunkt.
 */
export function useTimerLeft(t: LiveTimer | null): number {
  const [now, setNow] = useState(() => Date.now())
  const [local, setLocal] = useState<{ endsAt: number; at: number } | null>(null)
  const prev = useRef<number | null | undefined>(undefined) // undefined = lige åbnet
  const endsAt = t?.endsAt ?? null
  const remainingMs = t?.remainingMs ?? 0

  useEffect(() => {
    if (endsAt !== null && prev.current !== undefined && prev.current !== endsAt) setLocal({ endsAt, at: Date.now() + remainingMs })
    prev.current = endsAt
    if (endsAt === null) return
    const id = setInterval(() => setNow(Date.now()), 100)
    return () => clearInterval(id)
  }, [endsAt, remainingMs])

  if (!t) return 0
  const end = local && local.endsAt === endsAt ? local.at : endsAt
  return timerLeft({ ...t, endsAt: end }, now)
}
