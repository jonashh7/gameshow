import { useCallback, useEffect, useRef, useState } from 'react'
import { songUrl } from './songs'

const FADE_MS = 350
/** Er sangen startet for så kort tid siden, begynder den forfra i stedet for et stykke inde. */
const FRESH_MS = 1500
/** Så længe venter en ny sang højst på, at lyd og billeder er klar. */
const PATIENCE_MS = 1500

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

/** Når der er lyd nok til at spille uden stop. */
const soundReady = (a: HTMLAudioElement) =>
  new Promise<void>((done) => {
    a.addEventListener('canplaythrough', () => done(), { once: true })
    a.addEventListener('error', () => done(), { once: true })
  })

/**
 * En sangs position i sekunder, fra `startedAt` (ms). Er lyden blokeret, følger den uret.
 * En sang, der lige er startet, står på 0, til lyden og `prepare` er klar, så begyndelsen altid kommer med. `begin` er, hvornår den så begyndte.
 * Med `cued` må `startedAt` ligge lidt ude i fremtiden: tiden er negativ, til sangen begynder, og den tones ud til sidst.
 */
export function useSongTime(src: string, startedAt: number, end: number, cued = false, prepare?: () => Promise<unknown>) {
  const [fresh] = useState(() => !cued && Date.now() - startedAt < FRESH_MS)
  const [begin, setBegin] = useState(startedAt)
  const from = useRef<number | null>(fresh ? null : startedAt)
  const [t, setT] = useState(() => (fresh ? 0 : (Date.now() - startedAt) / 1000))
  const [blocked, setBlocked] = useState(false)
  const audio = useRef<HTMLAudioElement | null>(null)
  /** Den præcise tid lige nu, til billeder der tegnes oftere end `t` skifter. Uret tager over, når sangen er slut. */
  const now = useCallback(() => {
    const a = audio.current
    if (a && !a.paused) return a.currentTime
    return from.current === null ? 0 : (Date.now() - from.current) / 1000
  }, [])
  const ready = useRef(prepare)
  useEffect(() => {
    const late = Date.now() - startedAt
    const wait = !cued && late < FRESH_MS
    from.current = wait ? null : startedAt
    const offset = wait ? 0 : late / 1000
    if (offset >= end) return
    let cue: ReturnType<typeof setTimeout> | undefined
    const a = (audio.current = new Audio(songUrl(src)))
    a.preload = 'auto'
    a.currentTime = Math.max(0, offset)
    const play = () =>
      void a.play().catch((e: DOMException) => {
        if (e.name === 'NotAllowedError') setBlocked(true)
      })
    let gone = false
    if (wait) {
      const patience = new Promise((done) => (cue = setTimeout(done, PATIENCE_MS)))
      void Promise.race([patience, Promise.all([soundReady(a), ready.current?.()])]).then(() => {
        if (gone) return
        from.current = Date.now()
        setBegin(from.current)
        play()
      })
    } else if (cued && offset < 0) cue = setTimeout(play, -offset * 1000)
    else play()
    let raf = 0
    const frame = () => {
      const at = now()
      setT(Math.min(end, Math.round(at * 20) / 20))
      if (at < end) raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => {
      gone = true
      cancelAnimationFrame(raf)
      clearTimeout(cue)
      if (cued && !a.paused) fadeOut(a)
      else a.pause()
    }
  }, [src, startedAt, end, cued, now])
  return { t, now, blocked, begin }
}
