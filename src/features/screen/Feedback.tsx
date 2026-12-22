import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { LiveQuestion } from '../../core/content'
import { questionOnScreen, questionSound, scoreSound } from '../../core/feedback'
import type { LiveState, ScoreEvent } from '../../core/types'
import { playFx } from './sound'

/** Lyde til svar og point, og det røde kryds ved et forkert svar. */
export function Feedback({ events, live }: { events: ScoreEvent[]; live: LiveState }) {
  const seen = useRef<Set<string> | null>(null)
  const last = useRef<LiveQuestion | null>(null)
  const [cross, setCross] = useState(0)
  const question = questionOnScreen(live)
  const audible = live.isLive && live.scene !== 'black'

  useEffect(() => {
    const known = seen.current
    seen.current = new Set(events.map((e) => e.id))
    if (!known || !audible) return
    const sound = scoreSound(events.filter((e) => !known.has(e.id)), Date.now())
    if (sound) playFx(sound)
  }, [events, audible])

  useEffect(() => {
    const sound = questionSound(last.current, question)
    last.current = question
    if (sound) playFx(sound)
    if (sound === 'forkert') setCross((n) => n + 1)
  }, [question])

  useEffect(() => {
    if (cross === 0) return
    const t = setTimeout(() => setCross(0), 1100)
    return () => clearTimeout(t)
  }, [cross])

  return (
    <AnimatePresence>
      {cross > 0 && question && (
        <motion.div
          key={cross}
          className="pointer-events-none absolute inset-0 flex items-center justify-center bg-red-950/50"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.12 }}
        >
          <motion.svg
            viewBox="0 0 100 100"
            width={680}
            style={{ filter: 'drop-shadow(0 0 40px #ff2b4d)' }}
            initial={{ scale: 1.8 }}
            animate={{ scale: 1, x: [0, -40, 36, -24, 14, 0] }}
            transition={{ duration: 0.45 }}
          >
            <path d="M18 18L82 82M82 18L18 82" stroke="#ff2b4d" strokeWidth={15} strokeLinecap="round" />
            <path d="M18 18L82 82M82 18L18 82" stroke="#ffd9df" strokeWidth={4} strokeLinecap="round" />
          </motion.svg>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
