import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { INTRO_CUES as cues } from '../../core/introCues'
import type { Team } from '../../core/types'
import { Belt } from './Belt'
import { FaceOff } from './FaceOff'
import { bang, playFx } from './sound'

export const INTRO_SRC = `${import.meta.env.BASE_URL}audio/intro.mp3`

type Props = { startedAt: number; title: string; teams: Team[]; /** Body Slam-udgaven: stemplet hamrer ned over slutbilledet. */ edition?: boolean }

/** 0 = sangen kører, 1 = holdene kommer ind, 2 = titlen lander, 3 = "Lad showet begynde!" */
type Phase = 0 | 1 | 2 | 3

/**
 * Showets intro. Sang og animation ligger i public/intro/index.html, som selv holder takten og melder,
 * hvornår slutskærmen med de rigtige hold skal ind. Stikordene ligger i core/introCues.ts.
 */
export function IntroScene({ startedAt, title, teams, edition = false }: Props) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [phase, setPhase] = useState<Phase>(0)
  const [blocked, setBlocked] = useState(false)
  // Adressen låses, når introen starter, så et nyt hold ikke starter den forfra.
  const [src] = useState(() => `${import.meta.env.BASE_URL}intro/index.html?${new URLSearchParams({ start: String(startedAt), title, cues: JSON.stringify(cues) })}`)

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      const intro = (e.data as { intro?: unknown } | null)?.intro
      if (intro === 'blocked') setBlocked(true)
      else if (intro === 0 || intro === 1 || intro === 2 || intro === 3) setPhase(intro)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [])

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      <iframe ref={frame} className="absolute inset-0 h-full w-full border-0" src={src} allow="autoplay" title="Intro" />

      {/* Slutskærmen: holdene mod hinanden. Bliver stående, til hosten går videre. */}
      {phase >= 1 && <FaceOff teams={teams} title={<TitleText title={title} />} showTitle={phase >= 2} />}

      <AnimatePresence>
        {phase >= 3 && (
          <motion.div
            className="absolute inset-x-0 bottom-[45px] text-center font-retro text-[56px] font-black tracking-[0.2em] text-neon-yellow"
            style={{ textShadow: '0 0 20px #ffe14d, 0 0 50px #ff8a3d' }}
            initial={{ opacity: 0, scale: 0.4 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 12 }}
          >
            LAD SHOWET BEGYNDE!
          </motion.div>
        )}
      </AnimatePresence>

      {edition && <EditionStamp startedAt={startedAt} />}

      {blocked && (
        <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 font-retro text-[28px] text-white">
          Lyd blokeret: klik på skærmen før du går live
        </div>
      )}
    </div>
  )
}

/** Så længe efter introens begyndelse rammer stemplet. Sangens sidste slag er ved 20,5. Her skal Jonas' lydklip ind, når det er lavet. */
const STAMP_AT = 21.9

/** "Nytår? Nej!": klokken lyder, og BODYSLAM EDITION hamrer ned over holdene. */
function EditionStamp({ startedAt }: { startedAt: number }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const wait = startedAt + STAMP_AT * 1000 - Date.now()
    const timer = setTimeout(() => {
      setOn(true)
      if (wait < -1000) return // genindlæst bagefter: uden lyd
      bang()
      playFx('ringklokke', 0)
    }, Math.max(0, wait))
    return () => clearTimeout(timer)
  }, [startedAt])
  if (!on) return null
  return (
    <motion.div className="absolute inset-0" animate={{ x: [0, -26, 20, -12, 0], y: [0, 16, -12, 6, 0] }} transition={{ delay: 0.16, duration: 0.45 }} data-edition>
      <motion.div className="absolute inset-0 bg-[#07030d]" initial={{ opacity: 0 }} animate={{ opacity: 0.72 }} transition={{ duration: 0.16 }} />
      <motion.div className="absolute inset-0 flex flex-col items-center justify-center" initial={{ scale: 5, rotate: -18, opacity: 0 }} animate={{ scale: 1, rotate: -6, opacity: 1 }} transition={{ duration: 0.18, ease: 'easeIn' }}>
        <Belt width={760} />
        <div className="-mt-2 border-y-[14px] border-[#ffd21f] bg-[#c1121f] px-20 py-5 text-center font-retro font-black text-white" style={{ boxShadow: '0 30px 90px #000' }}>
          <div className="text-[190px] leading-none" style={{ textShadow: '0 10px 0 #5c0610' }}>BODYSLAM</div>
          <div className="mt-2 text-[92px] leading-none tracking-[0.34em] text-[#ffe14d]">EDITION</div>
        </div>
      </motion.div>
      <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 0 }} animate={{ opacity: [0, 0.9, 0] }} transition={{ delay: 0.14, duration: 0.5, times: [0, 0.1, 1] }} />
    </motion.div>
  )
}

function TitleText({ title, }: { title: string }) {
  const perLine = Math.max(8, Math.ceil(title.length / (title.length > 14 ? 2 : 1)))
  const size = Math.min(120, Math.floor(1700 / (perLine * 0.9)))
  return (
    <motion.h1
      className="font-display leading-[1.1] text-balance neon-pink"
      style={{ fontSize: size }}
      animate={{ opacity: [1, 0.85, 1, 0.95, 1] }}
      transition={{ duration: 2.2, repeat: Infinity }}
    >
      {title}
    </motion.h1>
  )
}
