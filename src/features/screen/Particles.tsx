import { useEffect, useRef } from 'react'
import { H, W, type G } from './roundIntros/draw'

/** Tegnes lidt grovere end skærmen. Det ses ikke i farten, men halverer arbejdet for grafikkortet. */
const SCALE = 2 / 3

/** Et gennemsigtigt lærred over scenen, der tegner i `seconds` sekunder og så er tomt. Langt lettere end mange løse elementer med hver sin skygge. */
export function Particles({ seconds, paint, className }: { seconds: number; paint: (g: G, t: number) => void; className?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const latest = useRef(paint)
  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    let raf = 0
    let from = 0
    const frame = (now: number) => {
      from ||= now
      const t = (now - from) / 1000
      g.setTransform(SCALE, 0, 0, SCALE, 0, 0)
      g.clearRect(0, 0, W, H)
      if (t > seconds) return
      latest.current(g, t)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [seconds])
  return <canvas ref={canvas} width={W * SCALE} height={H * SCALE} className={`pointer-events-none absolute max-w-none ${className}`} />
}
