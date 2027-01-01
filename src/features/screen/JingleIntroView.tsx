import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import { newsAt, VIDEO_SECONDS, type JingleIntro } from '../../core/music'
import type { Team } from '../../core/types'
import { BreakingNews, NEWS_COVERS } from './BreakingNews'
import { DRAW, jingleSrc } from './roundIntros'
import { H, RETRO, W } from './roundIntros/draw'
import { prepareIntro } from './roundIntros/prepare'
import { usePosters } from './roundIntros/usePosters'
import { smoothClock } from './smoothClock'
import { useSongTime } from './useSongTime'

const NOBODY: Team[] = []

/** Rundens intro med jingle. Bagefter bliver slutbilledet stående og bevæger sig roligt, til hosten går videre, eller breaking news bryder ind. */
export function JingleIntroView({ name, startedAt, title, news, teams }: { name: JingleIntro; startedAt: number; title: string; news?: boolean; teams: Team[] }) {
  const { now, blocked, begin } = useSongTime(jingleSrc(name), startedAt, VIDEO_SECONDS[name], false, () => prepareIntro(name, title))
  const canvas = useRef<HTMLCanvasElement>(null)
  // Holdenes billeder hænger på små plakater bag cowboyerne.
  const posters = usePosters(name === 'aftraekker' ? teams : NOBODY)
  useEffect(() => {
    const g = canvas.current?.getContext('2d', { alpha: false })
    if (!g) return
    let raf = 0
    let t = 0
    void document.fonts.load(RETRO(100))
    const smooth = smoothClock()
    const frame = (ts: number) => {
      t = Math.max(t, smooth(now(), ts)) // spring aldrig tilbage, når sangen slutter, og uret tager over
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.globalAlpha = 1
      DRAW[name](g, t, title, posters.current)
      if (news && t > newsAt(name) + NEWS_COVERS) return // skjult bag nyheden, så der er ingen grund til at tegne videre
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [name, title, now, news, posters])
  return (
    <motion.div className="absolute inset-0 bg-black" exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <canvas ref={canvas} width={W} height={H} className="h-full w-full" />
      {news && <BreakingNews startedAt={begin + newsAt(name) * 1000} teams={teams} />}
      {blocked && <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 font-retro text-[28px] text-white">Lyd blokeret: klik på skærmen</div>}
    </motion.div>
  )
}
