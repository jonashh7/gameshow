import { useEffect, useState } from 'react'

/** Måler, om skærmen kører jævnt. Tast M viser og skjuler den; den er kun til afprøvning før showet. */
export function FrameMeter() {
  const [on, setOn] = useState(false)
  const [text, setText] = useState('Måler …')
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key.toLowerCase() === 'm' && setOn((x) => !x)
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [])
  useEffect(() => {
    if (!on) return
    let raf = 0
    let last = 0
    let since = 0
    let frames = 0
    let slow = 0
    let worst = 0
    const frame = (now: number) => {
      if (last) {
        const gap = now - last
        frames++
        worst = Math.max(worst, gap)
        if (gap > 50) slow++
      } else since = now
      last = now
      if (now - since > 1000) {
        setText(`${Math.round(innerWidth * devicePixelRatio)}x${Math.round(innerHeight * devicePixelRatio)} · ${Math.round((frames * 1000) / (now - since))} billeder/s · længste ophold ${Math.round(worst)} ms · hak i alt ${slow}`)
        since = now
        frames = worst = 0
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [on])
  return on ? <div className="absolute top-3 left-3 z-50 rounded-lg bg-black/90 px-4 py-2 font-retro text-[24px] text-neon-yellow">{text}</div> : null
}
