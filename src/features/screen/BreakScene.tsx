import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { LiveBreak } from '../../core/content'
import { standings } from '../../core/scores'
import { useShow } from '../../core/store'
import type { Team } from '../../core/types'
import { drawPause } from './roundIntros/aftraekker'
import { H, RETRO, W } from './roundIntros/draw'
import { usePosters } from './roundIntros/usePosters'

/** Så ofte tegnes billedet. Det bevæger sig så langsomt, at flere billeder i sekundet kun ville belaste computeren. */
const FRAME_MS = 1000 / 30

/** Den rolige pause mellem to spørgsmål i buzzerrunden: cowboyerne venter ved knappen, mens hosten taler svaret færdigt. */
export function BreakScene({ b, teams }: { b: LiveBreak; teams: Team[] }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const posters = usePosters(teams)
  const events = useShow((s) => s.snapshot.events)
  const { number, total, matches } = b
  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    void document.fonts.load(RETRO(100))
    let raf = 0
    let last = -FRAME_MS
    let from: number | undefined
    const frame = (ts: number) => {
      raf = requestAnimationFrame(frame)
      if (ts - last < FRAME_MS - 2) return
      last = ts
      from ??= ts
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalAlpha = 1
      drawPause(g, (ts - from) / 1000, posters.current, number - 1, total)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [number, total, posters])

  return (
    <motion.div className="absolute inset-0 bg-black" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.6 }} data-break>
      <canvas ref={canvas} width={W} height={H} className="h-full w-full" />
      <div className="absolute inset-x-0 top-[44px] flex flex-col items-center text-center whitespace-nowrap">
        <div className="font-retro text-[72px] leading-none font-black neon-cyan">{matches ? (number === total ? 'HOVEDKAMPEN' : `KAMP ${number} AF ${total}`) : number === total ? 'SIDSTE SPØRGSMÅL' : `SPØRGSMÅL ${number} AF ${total}`}</div>
        <div className="mt-[20px] font-retro text-[36px] leading-none font-bold text-neon-yellow">{number === total ? 'Er I klar ved buzzeren?' : 'Snart går det løs igen'}</div>
      </div>
      <Leader standing={standings(teams, events)} />
    </motion.div>
  )
}

/** Hvem fører, og med hvor meget? Pointene selv står i bjælken nederst. */
function Leader({ standing }: { standing: ReturnType<typeof standings> }) {
  if (standing.length < 2) return null
  const [first, second] = standing
  const lead = first.score - second.score
  return (
    <div className="absolute inset-x-0 top-[368px] flex justify-center">
      <div className="max-w-[1100px] truncate rounded-full border-4 bg-black/75 px-10 py-2 font-retro text-[38px] leading-tight font-black text-white" style={{ borderColor: lead ? first.team.color : '#ffffff' }}>
        {lead ? (
          <>
            <span style={{ color: first.team.color }}>{first.team.name}</span> fører med {lead}
          </>
        ) : (
          'Det står lige'
        )}
      </div>
    </div>
  )
}
