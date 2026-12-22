import { useEffect, useRef, useState } from 'react'

/** En sangs position i sekunder, fra `startedAt` (ms). Uden lyd (preview eller blokeret) følger den uret. */
export function useSongTime(src: string, startedAt: number, end: number, silent: boolean) {
  const [t, setT] = useState(() => (Date.now() - startedAt) / 1000)
  const [blocked, setBlocked] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  useEffect(() => {
    const offset = (Date.now() - startedAt) / 1000
    if (offset >= end) return
    let a: HTMLAudioElement | null = null
    if (!silent) {
      a = audio.current = new Audio(src)
      a.currentTime = Math.max(0, offset)
      a.play().catch((e: DOMException) => {
        if (e.name === 'NotAllowedError') setBlocked(true)
      })
    }
    let raf = 0
    const frame = () => {
      const now = a && !a.paused ? a.currentTime : (Date.now() - startedAt) / 1000
      setT(Math.min(end, Math.round(now * 20) / 20))
      if (now < end) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      cancelAnimationFrame(raf)
      a?.pause()
    }
  }, [src, startedAt, end, silent])
  return { t, blocked }
}
