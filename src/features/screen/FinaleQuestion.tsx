import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { gain, type LiveQuestion } from '../../core/content'
import { useShow } from '../../core/store'
import { HateMeter, LAST_LEVEL } from './HateMeter'
import { bang, heartbeat, playFx } from './sound'

/** Så længe ses måleren, som den stod, før den stiger. */
const RISE_MS = 900
/** "Sidste spørgsmål" fylder hele skærmen først. Slaget i lyden rammer efter 1 sekund (scripts/make-lead-sound.py). */
const LAST_MS = 3300
const LAST_HIT = 1
/** Tid mellem hjerteslagene på hvert trin. Det går hurtigere, jo tættere showet er på slutningen. */
const BEAT_MS = [1500, 1250, 1000, 800, 620]

/** Målerens trin: fra det laveste på det første spørgsmål til det højeste på det sidste. */
const levelOf = (n: number, total: number) => (n < 1 ? -1 : total < 2 ? LAST_LEVEL : Math.round(((n - 1) / (total - 1)) * LAST_LEVEL))

/**
 * Spørgsmål, som hosten selv læser op. Teksten er slet ikke sendt til skærmen, så ingen kan læse sig til et forspring.
 * I stedet ses det, der er på spil, vejen mod det sidste spørgsmål og et had-o-meter, der stiger. Farve og puls tager til undervejs.
 */
export function FinaleQuestion({ q }: { q: LiveQuestion }) {
  const last = q.number >= q.total
  const level = levelOf(q.number, q.total)
  const [announcing, setAnnouncing] = useState(last)
  const [risen, setRisen] = useState(false)
  useEffect(() => {
    if (last) playFx('foering')
    const show = setTimeout(() => setAnnouncing(false), LAST_MS)
    const rise = setTimeout(() => {
      setRisen(true)
      if (last) bang()
    }, RISE_MS + (last ? LAST_MS : 0))
    return () => {
      clearTimeout(show)
      clearTimeout(rise)
    }
  }, [last])
  const answered = q.answer !== null
  const answer = q.answer || '—'
  const glow = usePulse(BEAT_MS[level], risen && !answered)
  const title = last ? 'SIDSTE SPØRGSMÅL' : q.number === q.total - 1 ? 'NÆSTSIDSTE SPØRGSMÅL' : `SPØRGSMÅL ${q.number} AF ${q.total}`

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      {/* Går ud over kanten, fordi indholdet er gjort mindre af hensyn til pointbjælken. */}
      <div
        className="absolute -inset-[200px] transition-opacity duration-1000"
        style={{ background: 'radial-gradient(ellipse at 50% 45%, #ff2b4d55, #7a0b2ccc 55%, #3a0418 85%)', opacity: risen ? level * 0.22 : Math.max(0, level - 1) * 0.22 }}
      />
      <div ref={glow} className="absolute -inset-[200px] opacity-0" style={{ background: 'radial-gradient(ellipse at 50% 50%, transparent 35%, #ff2b4d 100%)' }} />

      <motion.div
        className="absolute top-[255px] left-[560px] w-[800px]"
        initial={false}
        animate={answered ? { scale: 1.25, opacity: 0.12 } : { scale: 1, opacity: 1 }}
        transition={{ duration: 0.5 }}
      >
        <HateMeter level={levelOf(risen ? q.number : q.number - 1, q.total)} jolt={q.wrong ?? 0} />
      </motion.div>

      <div className="absolute inset-x-0 top-[34px] flex flex-col items-center gap-5">
        <div className={`font-retro text-[60px] leading-none font-black ${last ? 'neon-pink' : 'neon-cyan'}`}>{title}</div>
        <Road number={q.number} total={q.total} />
      </div>

      <AnimatePresence>
        {!answered && (
          <motion.div className="absolute inset-x-[50px] top-[235px] flex justify-between" exit={{ opacity: 0 }} transition={{ duration: 0.25 }}>
            <Big label="RIGTIGT" value={`+${gain(q)}`} color="#39ff88" delay={0.25} />
            {q.penalty ? <Big label="FORKERT" value={`−${q.penalty}`} color="#ff4d6d" delay={0.5} /> : null}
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

      <AnimatePresence>{announcing && !answered && <LastQuestion />}</AnimatePresence>
    </motion.div>
  )
}

/** Hjerteslaget: lyden og det røde skær i kanten kommer i samme øjeblik. */
function usePulse(ms: number, on: boolean) {
  const ref = useRef<HTMLDivElement>(null)
  const silent = useShow((s) => s.snapshot.live.musicOff)
  useEffect(() => {
    if (!on) return
    const beat = setInterval(() => {
      ref.current?.animate({ opacity: [0, 0.55, 0.15, 0.4, 0] }, { duration: Math.min(600, ms), easing: 'ease-out' })
      if (!silent) heartbeat()
    }, ms)
    return () => clearInterval(beat)
  }, [ms, on, silent])
  return ref
}

/** Vejen mod det sidste spørgsmål, som er størst og rødt. */
function Road({ number, total }: { number: number; total: number }) {
  return (
    <div className="flex items-center">
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
        const goal = n === total
        const here = n === number
        const color = goal ? '#ff2b4d' : '#00f0ff'
        return (
          <div key={n} className="flex items-center">
            {n > 1 && <div className="h-[10px] w-[130px]" style={{ background: n <= number ? color : '#ffffff33' }} />}
            <div
              className="flex items-center justify-center rounded-full border-[6px] font-retro font-black"
              style={{
                width: goal ? 92 : 66,
                height: goal ? 92 : 66,
                fontSize: goal ? 44 : 32,
                borderColor: n <= number || goal ? color : '#ffffff55',
                background: n <= number ? color : '#0b0614',
                color: n <= number ? '#0b0614' : goal ? color : '#ffffffaa',
                boxShadow: here ? `0 0 45px 8px ${color}` : 'none',
              }}
            >
              {n}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Slås op over hele skærmen, før det sidste spørgsmål begynder. */
function LastQuestion() {
  const slam = { type: 'spring', stiffness: 320, damping: 17 } as const
  return (
    <motion.div
      className="absolute -inset-[200px] flex flex-col items-center justify-center bg-[#07030d] font-retro font-black"
      exit={{ opacity: 0, scale: 1.15 }}
      transition={{ duration: 0.4 }}
      data-last-question
    >
      <motion.div
        className="absolute inset-0"
        style={{ background: 'radial-gradient(circle at 50% 50%, #ff2b4d, #7a0b2c 45%, #1c0210 80%)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0.25, 1, 0.75] }}
        transition={{ duration: LAST_HIT + 0.6, times: [0, 0.6, 0.63, 1] }}
      />
      <motion.div className="relative text-[250px] leading-[1.1] neon-pink" initial={{ x: -2200 }} animate={{ x: 0 }} transition={{ ...slam, delay: LAST_HIT - 0.12 }}>
        SIDSTE
      </motion.div>
      <motion.div className="relative text-[190px] leading-[1.1] text-neon-yellow" initial={{ x: 2200 }} animate={{ x: 0 }} transition={{ ...slam, delay: LAST_HIT - 0.12 }}>
        SPØRGSMÅL
      </motion.div>
      <motion.div className="relative mt-8 text-[64px] text-white" initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: LAST_HIT + 0.7 }}>
        NU AFGØRES DET HELE
      </motion.div>
    </motion.div>
  )
}

function Big({ label, value, color, delay }: { label: string; value: string; color: string; delay: number }) {
  return (
    <motion.div
      className="flex h-[600px] w-[500px] flex-col items-center justify-center rounded-[50px] border-[7px] bg-black/85 font-retro font-black"
      style={{ borderColor: color, boxShadow: `0 0 70px ${color}66` }}
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 170, damping: 13, delay }}
    >
      <span className="text-[50px] tracking-[0.12em] text-white">{label}</span>
      <span className="text-[290px] leading-[1.1]" style={{ color }}>
        {value}
      </span>
      <span className="text-[50px] tracking-[0.12em] text-white/80">POINT</span>
    </motion.div>
  )
}
