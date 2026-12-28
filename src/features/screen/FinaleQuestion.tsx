import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { gain, type LiveQuestion } from '../../core/content'
import { BrokenTv, LAST_STAGE } from './BrokenTv'

/** Så længe ses fjernsynet, som det var, før det næste slag rammer. */
const HIT_MS = 900

/** Hvor ødelagt er fjernsynet? Fra helt på det første spørgsmål til smadret på det sidste. */
const stageOf = (n: number, total: number) => (total < 2 ? LAST_STAGE : Math.round(((n - 1) / (total - 1)) * LAST_STAGE))

/**
 * Spørgsmål, som hosten selv læser op. Teksten er slet ikke sendt til skærmen, så ingen kan læse sig til et forspring.
 * I stedet ses det, der er på spil, og et fjernsyn, hvor kærligheden går i stykker spørgsmål for spørgsmål.
 */
export function FinaleQuestion({ q }: { q: LiveQuestion }) {
  const stage = stageOf(q.number, q.total)
  const [hit, setHit] = useState(q.number <= 1)
  useEffect(() => {
    const t = setTimeout(() => setHit(true), HIT_MS)
    return () => clearTimeout(t)
  }, [])
  const answered = q.answer !== null
  const answer = q.answer || '—'

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      <div className="absolute inset-x-[90px] top-[50px] flex items-center justify-between font-retro text-[34px] font-bold">
        <span className="neon-cyan">{q.roundTitle}</span>
        <span className="text-white/70">
          {q.number} / {q.total}
        </span>
      </div>

      <motion.div
        className="absolute top-[120px] left-[70px] w-[1000px]"
        initial={false}
        animate={answered ? { x: 390, opacity: 0.16 } : { x: 0, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <BrokenTv stage={hit ? stage : stageOf(q.number - 1, q.total)} jolt={(hit && q.number > 1 ? 1 : 0) + (q.wrong ?? 0)} />
      </motion.div>

      <AnimatePresence>
        {!answered && (
          <motion.div className="absolute top-[130px] right-[90px] flex w-[700px] flex-col items-stretch gap-7" exit={{ opacity: 0, x: 200 }} transition={{ duration: 0.3 }}>
            <Big label="RIGTIGT SVAR" value={`+${gain(q)}`} color="#39ff88" delay={0.25} />
            {q.penalty ? <Big label="FORKERT SVAR" value={`−${q.penalty}`} color="#ff4d6d" delay={0.5} /> : null}
            <motion.div
              className="text-center font-retro text-[50px] font-black neon-cyan"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.9 }}
            >
              LYT GODT EFTER
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {answered && (
          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center gap-14 px-[110px] text-center"
            initial={{ opacity: 0, y: 60, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.15 }}
          >
            <h2 className="max-w-[1600px] font-sans text-[64px] leading-tight font-extrabold text-white">{q.prompt}</h2>
            <div className="max-w-[1700px] rounded-3xl border-4 border-neon-yellow bg-black/90 px-16 py-7 shadow-[0_0_80px_#ffe14d88]">
              <div className="font-retro text-[28px] font-bold tracking-[0.4em] text-neon-yellow">SVAR</div>
              <div className="font-retro leading-tight font-black text-white" style={{ fontSize: answer.length > 60 ? 54 : 84 }}>
                {answer}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}

function Big({ label, value, color, delay }: { label: string; value: string; color: string; delay: number }) {
  return (
    <motion.div
      className="flex flex-col items-center rounded-[44px] border-[6px] bg-black/80 pt-5 pb-6 font-retro font-black"
      style={{ borderColor: color, boxShadow: `0 0 70px ${color}66` }}
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 170, damping: 13, delay }}
    >
      <span className="text-[38px] tracking-[0.2em] text-white">{label}</span>
      <span className="text-[190px] leading-[1.02]" style={{ color }}>
        {value}
      </span>
      <span className="text-[38px] tracking-[0.2em] text-white/80">POINT</span>
    </motion.div>
  )
}
