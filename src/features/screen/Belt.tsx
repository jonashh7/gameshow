import { useEffect, useRef, type CSSProperties } from 'react'
import { paintBelt } from './roundIntros/wrestling'

/** Mesterbæltet som billede. Tegnes én gang og bevæges kun som en færdig flade. */
export function Belt({ width, className, style }: { width: number; className?: string; style?: CSSProperties }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    const k = canvas.current!.width / 960
    g.setTransform(k, 0, 0, k, canvas.current!.width / 2, canvas.current!.height / 2)
    g.clearRect(-480, -210, 960, 420)
    paintBelt(g)
  }, [width])
  return <canvas ref={canvas} width={width * 1.5} height={Math.round(width * 1.5 * (420 / 960))} className={className} style={{ width, height: width * (420 / 960), ...style }} />
}
