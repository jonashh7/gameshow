import { useCallback, useEffect, useRef, useState } from 'react'

const FADE_MS = 350

/** Toner sangen ud i stedet for at klippe den, når hosten springer videre. */
function fadeOut(a: HTMLAudioElement) {
  const from = performance.now()
  const id = setInterval(() => {
    const left = 1 - (performance.now() - from) / FADE_MS
    a.volume = Math.max(0, left)
    if (left <= 0) {
      a.pause()
      clearInterval(id)
    }
  }, 30)
}

/**
 * En sangs position i sekunder, fra `startedAt` (ms). Uden lyd (preview eller blokeret) følger den uret.
 * Med `from` begynder sangen først dér: `t` er stadig tiden i sangen, og før `from` er der stille.
 * Med `cued` må `startedAt` ligge lidt ude i fremtiden: tiden er negativ, til sangen begynder, og den tones ud til sidst.
 */
export function useSongTime(src: string, startedAt: number, end: number, silent: boolean, cued = false, from = 0) {
  const [t, setT] = useState(() => (Date.now() - startedAt) / 1000)
  const [blocked, setBlocked] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  /** Den præcise tid lige nu, til billeder der tegnes oftere end `t` skifter. Uret tager over, når sangen er slut. */
  const now = useCallback(() => {
    const a = audio.current
    return a && !a.paused ? a.currentTime : (Date.now() - startedAt) / 1000
  }, [startedAt])
  useEffect(() => {
    const offset = (Date.now() - startedAt) / 1000
    if (offset >= end) return
    let a: HTMLAudioElement | null = null
    let cue: ReturnType<typeof setTimeout> | undefined
    if (!silent) {
      a = audio.current = new Audio(src)
      a.currentTime = Math.max(from, offset)
      const play = () =>
        void a!.play().catch((e: DOMException) => {
          if (e.name === 'NotAllowedError') setBlocked(true)
        })
      if (cued && offset < from) cue = setTimeout(play, (from - offset) * 1000)
      else play()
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
      clearTimeout(cue)
      if (cued && a && !a.paused) fadeOut(a)
      else a?.pause()
    }
  }, [src, startedAt, end, silent, cued, from])
  return { t, now, blocked }
}
