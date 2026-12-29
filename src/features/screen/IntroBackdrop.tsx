import { useEffect, useRef } from 'react'
import { vignette } from './introStyle'
import { H, RETRO, W, type G } from './roundIntros/draw'

/** Lærredet bag en scene. `paint` får sekunder siden `startedAt`. */
export function IntroBackdrop({ startedAt, paint }: { startedAt?: number; paint: (g: G, t: number) => void }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    void document.fonts.load(RETRO(80))
    const from = performance.now() - (startedAt === undefined ? 0 : Date.now() - startedAt)
    let raf = 0
    const frame = (now: number) => {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalAlpha = 1
      paint(g, Math.max(0, (now - from) / 1000))
      vignette(g)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [startedAt, paint])
  return <canvas ref={canvas} width={W} height={H} className="absolute inset-0 h-full w-full" />
}
