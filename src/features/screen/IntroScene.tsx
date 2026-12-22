import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { IntroCues } from '../../core/introCues'
import type { Team } from '../../core/types'
import { FaceOff } from './FaceOff'
import { usePreview } from './preview'

export const INTRO_SRC = `${import.meta.env.BASE_URL}audio/intro.mp3`

type Props = { startedAt: number; title: string; teams: Team[]; cues: IntroCues }

/** 0 = sangen kører, 1 = holdene kommer ind, 2 = titlen lander, 3 = "Lad showet begynde!" */
type Phase = 0 | 1 | 2 | 3

/**
 * Showets intro. Sang og animation ligger i public/intro/index.html, som selv holder takten og melder,
 * hvornår slutskærmen med de rigtige hold skal ind. Stikordene ligger i core/introCues.ts.
 */
export function IntroScene({ startedAt, title, teams, cues }: Props) {
  const preview = usePreview()
  const frame = useRef<HTMLIFrameElement>(null)
  const [phase, setPhase] = useState<Phase>(0)
  const [blocked, setBlocked] = useState(false)
  // Adressen låses, når introen starter, så et nyt hold ikke starter den forfra.
  const [src] = useState(() => `${import.meta.env.BASE_URL}intro/index.html?${new URLSearchParams({ start: String(startedAt), title, cues: JSON.stringify(cues) })}`)

  useEffect(() => {
    if (preview) {
      // Kontrolpanelets preview har hverken lyd eller video og følger uret.
      const timers = [cues.teams, cues.end, cues.end + 0.28].map((at, i) =>
        setTimeout(() => setPhase((i + 1) as Phase), Math.max(0, startedAt + at * 1000 - Date.now())),
      )
      return () => timers.forEach(clearTimeout)
    }
    const onMessage = (e: MessageEvent) => {
      if (e.source !== frame.current?.contentWindow) return
      const intro = (e.data as { intro?: unknown } | null)?.intro
      if (intro === 'blocked') setBlocked(true)
      else if (intro === 0 || intro === 1 || intro === 2 || intro === 3) setPhase(intro)
    }
    window.addEventListener('message', onMessage)
    return () => window.removeEventListener('message', onMessage)
  }, [preview, startedAt, cues.teams, cues.end])

  return (
    <div className="absolute inset-0 overflow-hidden bg-black">
      {preview ? (
        <div className="synth-bg">
          <div className="synth-grid" />
        </div>
      ) : (
        <iframe ref={frame} className="absolute inset-0 h-full w-full border-0" src={src} allow="autoplay" title="Intro" />
      )}

      {preview && phase === 0 && (
        <div className="absolute inset-x-[100px] inset-y-0 flex items-center justify-center text-center">
          <TitleText title={title} />
        </div>
      )}

      {/* Slutskærmen: holdene mod hinanden. Bliver stående, til hosten går videre. */}
      {phase >= 1 && <FaceOff teams={teams} title={<TitleText title={title} max={120} />} showTitle={phase >= 2} />}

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

      {blocked && (
        <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 font-retro text-[28px] text-white">
          Lyd blokeret: klik på skærmen før du går live
        </div>
      )}
    </div>
  )
}

function TitleText({ title, max = 150 }: { title: string; max?: number }) {
  const perLine = Math.max(8, Math.ceil(title.length / (title.length > 14 ? 2 : 1)))
  const size = Math.min(max, Math.floor(1700 / (perLine * 0.9)))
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
