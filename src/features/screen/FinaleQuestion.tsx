import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { LiveQuestion } from '../../core/content'
import { useShow } from '../../core/store'
import { drawChaos, H, LEVELS, W } from './finaleChaos'
import { BAR_H } from './ScoreBar'
import { bang, heartbeat, playFx } from './sound'
import { STAGE_H } from './Stage'
import { Stakes } from './Stakes'

/** "Sidste spørgsmål" fylder hele skærmen først. Slaget i lyden rammer efter 1 sekund (scripts/make-lead-sound.py). */
const LAST_MS = 3300
const LAST_HIT = 1
/** Tid mellem hjerteslagene på hvert trin. Det går hurtigere, jo tættere showet er på slutningen. */
const BEAT_MS = [1500, 1250, 1000, 800, 620]
/** Hvor meget nummeret ryster (px). */
const SHAKE = [0, 0, 1.5, 3.5, 6]

/** Hvor vildt er det? Fra det første spørgsmål til det sidste. */
const levelOf = (n: number, total: number) => (total < 2 ? LEVELS.length - 1 : Math.round(((n - 1) / (total - 1)) * (LEVELS.length - 1)))

/**
 * Spørgsmål, som hosten selv læser op. Teksten er slet ikke sendt til skærmen, så ingen kan læse sig til et forspring.
 * I stedet ses spørgsmålets nummer og vejen mod det sidste, mens det hele bliver vildere og vildere.
 */
export function FinaleQuestion({ q }: { q: LiveQuestion }) {
  const last = q.number >= q.total
  const level = levelOf(q.number, q.total)
  const [begun, setBegun] = useState(!last)
  useEffect(() => {
    if (!last) return
    playFx('foering')
    const t = setTimeout(() => {
      setBegun(true)
      bang()
    }, LAST_MS)
    return () => clearTimeout(t)
  }, [last])
  const answered = q.answer !== null
  const answer = q.answer || '—'
  const { canvas, number } = useChaos(level, begun && !answered)
  // Hvidt ville drukne i ilden til sidst.
  const color = last ? '#ff2b4d' : LEVELS[level].colors[0]

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }}>
      {/* Indholdet er gjort mindre af hensyn til pointbjælken. Lærredet gøres tilsvarende større, så det når helt ud til kanten. */}
      <canvas
        ref={canvas}
        width={W}
        height={H}
        className="absolute inset-0 h-full w-full origin-top transition-opacity duration-500"
        style={{ transform: `scale(${STAGE_H / (STAGE_H - BAR_H)})`, opacity: answered ? 0.3 : 1 }}
      />

      <AnimatePresence>
        {!answered && begun && (
          <motion.div className="absolute inset-0 flex flex-col items-center font-retro font-black" exit={{ opacity: 0, scale: 1.2 }} transition={{ duration: 0.25 }}>
            <div className="mt-[30px] rounded-full bg-black/65 px-14 py-3 text-[84px] leading-none text-white" style={{ textShadow: `0 0 12px ${color}, 0 0 40px ${color}` }}>
              {last ? 'SIDSTE SPØRGSMÅL' : 'SPØRGSMÅL'}
            </div>
            <motion.div initial={{ scale: 5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 17, delay: 0.15 }}>
              <div ref={number}>
                <div className={SHAKE[level] ? 'finale-rattle' : ''} style={{ ['--shake' as string]: `${SHAKE[level]}px` }}>
                  <div className="text-[540px] leading-[1.03] text-white" style={{ WebkitTextStroke: `10px ${color}`, paintOrder: 'stroke', textShadow: `0 0 30px ${color}, 0 0 110px ${color}` }}>
                    {q.number}
                  </div>
                </div>
              </div>
            </motion.div>
            <Road number={q.number} total={q.total} />
            <div className="mt-[40px] origin-top scale-[1.35]">
              <Stakes q={q} />
            </div>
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

      <AnimatePresence>{!begun && !answered && <LastQuestion />}</AnimatePresence>
    </motion.div>
  )
}

/** Tegner effekterne og slår hjerteslaget: lyden, chokbølgen og nummeret, der hopper, kommer i samme øjeblik. */
function useChaos(level: number, beating: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const number = useRef<HTMLDivElement>(null)
  const beatAt = useRef(-Infinity)
  const silent = useShow((s) => s.snapshot.live.musicOff)

  useEffect(() => {
    const g = canvas.current?.getContext('2d')
    if (!g) return
    let raf = 0
    const frame = (ts: number) => {
      drawChaos(g, level, ts / 1000, (ts - beatAt.current) / 1000)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [level])

  useEffect(() => {
    if (!beating) return
    const beat = setInterval(() => {
      beatAt.current = performance.now()
      const big = 1.04 + level * 0.03
      number.current?.animate({ transform: ['scale(1)', `scale(${big})`, 'scale(1)'] }, { duration: 320, easing: 'ease-out' })
      if (!silent) heartbeat()
    }, BEAT_MS[level])
    return () => clearInterval(beat)
  }, [level, beating, silent])

  return { canvas, number }
}

/** Vejen mod det sidste spørgsmål, som er størst og rødt. */
function Road({ number, total }: { number: number; total: number }) {
  return (
    <div className="flex items-center rounded-full bg-black/65 px-8 py-3">
      {Array.from({ length: total }, (_, i) => i + 1).map((n) => {
        const goal = n === total
        const here = n === number
        const color = goal ? '#ff2b4d' : '#00f0ff'
        const size = goal ? 122 : 92
        return (
          <div key={n} className="flex items-center">
            {n > 1 && <div className="h-[14px] w-[150px]" style={{ background: n <= number ? color : '#ffffff40' }} />}
            <div
              className="flex items-center justify-center rounded-full border-[7px]"
              style={{
                width: size,
                height: size,
                fontSize: size * 0.5,
                borderColor: here ? '#ffffff' : n <= number || goal ? color : '#ffffff66',
                background: n <= number ? color : '#0b0614',
                color: n <= number ? '#0b0614' : goal ? color : '#ffffffbb',
                boxShadow: here ? `0 0 55px 14px ${color}` : 'none',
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
  const slam = { type: 'spring', stiffness: 320, damping: 28 } as const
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
