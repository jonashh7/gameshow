import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { gain, type LiveQuestion } from '../../core/content'
import { drawChaos, H, LEVELS, W } from './finaleChaos'
import { MediaView } from './MediaView'
import { PhoneQr } from './PhoneQr'
import { BAR_H } from './ScoreBar'
import { playFx } from './sound'
import { STAGE_H } from './Stage'

/** Overgangen til et nyt spørgsmål. Den sidste får lidt længere tid. Slaget i lyden rammer efter 1 sekund (scripts/make-lead-sound.py). */
export const TRANSITION_MS = 2500
export const LAST_MS = 3300
const HIT = 1
/** Lys og ild tegnes lidt grovere end resten. Det kan ikke ses i farten, men halverer arbejdet for grafikkortet. */
const CHAOS_SCALE = 2 / 3
/** Spørgsmålet, der sidst fik sin overgang, så den ikke spiller igen, når stillingen eller et VAR-tjek har været fremme. */
let introduced = ''

/** Hvor vild er overgangen? Fra det første spørgsmål til det sidste. */
export const levelOf = (n: number, total: number) => (total < 2 ? LEVELS.length - 1 : Math.round(((n - 1) / (total - 1)) * (LEVELS.length - 1)))

/**
 * Spørgsmål, som hosten selv læser op. Teksten er slet ikke sendt til skærmen, så ingen kan læse sig til et forspring.
 * Først en kort, vild overgang. Bagefter står skærmen helt stille med pointene, så alle kan koncentrere sig om at lytte.
 */
export function FinaleQuestion({ q }: { q: LiveQuestion }) {
  const last = q.number >= q.total
  const answered = q.answer !== null
  const answer = q.answer || '—'
  const [calm, setCalm] = useState(() => answered || introduced === q.questionId)
  useEffect(() => {
    introduced = q.questionId
    if (calm) return
    playFx('foering')
    const t = setTimeout(() => setCalm(true), last ? LAST_MS : TRANSITION_MS)
    return () => clearTimeout(t)
  }, [q.questionId, calm, last])

  return (
    <motion.div className="absolute inset-0" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
      {/* Går ud over kanten, fordi indholdet er gjort mindre af hensyn til pointbjælken. */}
      <div className="absolute -inset-[200px]" style={{ background: 'radial-gradient(ellipse at 50% 42%, #2a1152, #0b0614 70%)' }} />

      {!answered && (
        <div className="absolute inset-0 flex flex-col items-center font-retro font-black">
          <div className={`mt-[40px] text-[76px] leading-none ${last ? 'neon-pink' : 'neon-cyan'}`}>{q.tiebreak ? 'UAFGJORT: OMKAMP' : last ? 'SIDSTE SPØRGSMÅL' : `SPØRGSMÅL ${q.number} AF ${q.total}`}</div>
          <div className={q.media ? 'mt-[20px] mb-[120px]' : 'mt-[34px]'}>
            {q.tiebreak ? <div className={`flex items-center text-[54px] text-white ${q.media ? 'h-[70px]' : 'h-[122px]'}`}>DET NÆRMESTE HOLD VINDER SHOWET</div> : <Road number={q.number} total={q.total} />}
          </div>
          <div className="mt-[56px] flex items-center gap-[70px]">
            {q.phoneAnswer && <PhoneQr kind={q.phoneAnswer} />}
            <Big label={q.closest ? 'TÆTTEST PÅ' : 'RIGTIGT'} value={`+${gain(q)}`} color="#39ff88" />
            {q.penalty ? <Big label="FORKERT" value={`−${q.penalty}`} color="#ff4d6d" /> : null}
          </div>
        </div>
      )}

      <AnimatePresence>
        {answered && (
          <motion.div
            className={`absolute inset-0 flex flex-col items-center px-[110px] text-center ${q.media ? 'justify-start gap-6 pt-[30px]' : 'justify-center gap-14'}`}
            initial={{ opacity: 0, y: 60, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{ type: 'spring', stiffness: 200, damping: 18, delay: 0.15 }}
          >
            <h2 className={`max-w-[1700px] font-sans leading-tight font-extrabold text-white ${q.media ? 'text-[46px]' : 'text-[64px]'}`}>{q.prompt}</h2>
            <div className="max-w-[1700px] rounded-3xl border-4 border-neon-yellow bg-black/90 px-16 py-7 shadow-[0_0_80px_#ffe14d88]">
              <div className="font-retro text-[28px] font-bold tracking-[0.4em] text-neon-yellow">SVAR</div>
              <div className="font-retro leading-tight font-black text-white" style={{ fontSize: answer.length > 60 ? 54 : 84 }}>
                {answer}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Samme afspiller før og efter svaret, så sangen ikke begynder forfra. */}
      {q.media && (
        <div className="absolute inset-x-0 flex justify-center" style={{ top: answered ? 400 : 222 }}>
          <MediaView q={q} width={answered ? 900 : 1100} height={answered ? 506 : 110} />
        </div>
      )}

      <AnimatePresence>{!calm && !answered && <Transition number={q.number} level={levelOf(q.number, q.total)} end={last ? (q.tiebreak ? { words: ['OMKAMP', 'DET STÅR LIGE'], size: 140 } : { words: ['SIDSTE', 'SPØRGSMÅL'], size: 200 }) : undefined} />}</AnimatePresence>
    </motion.div>
  )
}

/** Lys, lyn og ild over hele skærmen, og så lander nummeret med et brag. */
export function Transition({ number, level, end }: { number: number; level: number; /** Det sidste spørgsmål: to linjer i stedet for nummeret, og størrelsen på den nederste. */ end?: { words: [string, string]; size: number } }) {
  const last = end !== undefined
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current?.getContext('2d', { alpha: false })
    if (!g) return
    const start = performance.now()
    let raf = 0
    const frame = () => {
      const t = (performance.now() - start) / 1000
      g.setTransform(CHAOS_SCALE, 0, 0, CHAOS_SCALE, 0, 0)
      drawChaos(g, level, t + 5, t - HIT)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [level])
  // Hvidt ville drukne i ilden til sidst.
  const color = last ? '#ff2b4d' : LEVELS[level].colors[0]
  const slam = { type: 'spring', stiffness: 320, damping: 24, delay: HIT - 0.12 } as const
  return (
    <motion.div className="absolute inset-0 font-retro font-black text-white" exit={{ opacity: 0 }} transition={{ duration: 0.45 }} data-transition>
      <canvas ref={canvas} width={W * CHAOS_SCALE} height={H * CHAOS_SCALE} className="absolute inset-0 h-full w-full origin-top" style={{ transform: `scale(${STAGE_H / (STAGE_H - BAR_H)})` }} />
      {last ? (
        <div className="absolute inset-0 flex flex-col items-center justify-center pb-[80px]">
          <motion.div className="will-change-transform" initial={{ x: -2200 }} animate={{ x: 0 }} transition={slam}>
            <GlowText text={end.words[0]} size={270} line={1.1} color={color} />
          </motion.div>
          <motion.div className="will-change-transform" initial={{ x: 2200 }} animate={{ x: 0 }} transition={slam}>
            <GlowText text={end.words[1]} size={end.size} line={1.1} color={color} />
          </motion.div>
        </div>
      ) : (
        <motion.div
          className="absolute inset-0 flex items-center justify-center pb-[220px] will-change-transform"
          initial={{ scale: 7, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ ...slam, opacity: { delay: HIT - 0.12, duration: 0.1 } }}
        >
          <GlowText text={String(number)} size={720} line={1} color={color} />
        </motion.div>
      )}
    </motion.div>
  )
}

/** Plads til skæret rundt om bogstaverne. */
const GLOW = 170

/**
 * Tekst med kant og skær, tegnet én gang på sit eget lærred. Som almindelig tekst skulle skæret regnes om i hvert billede,
 * mens den flyver ind i syv gange størrelse, og så hakker hele overgangen.
 */
function GlowText({ text, size, line, color }: { text: string; size: number; line: number; color: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    const c = canvas.current!
    const g = c.getContext('2d')!
    const font = `900 ${size}px Orbitron, system-ui, sans-serif`
    g.font = font
    const m = g.measureText(text)
    c.width = Math.ceil(m.width) + 2 * GLOW
    c.height = size * line + 2 * GLOW
    c.style.margin = `${-GLOW}px`
    g.font = font
    g.textAlign = 'center'
    g.lineJoin = 'round'
    g.lineWidth = 10
    g.strokeStyle = g.shadowColor = color
    const y = c.height / 2 + (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2
    for (const blur of [110, 30]) {
      g.shadowBlur = blur
      g.strokeText(text, c.width / 2, y)
      g.fillStyle = color
      g.fillText(text, c.width / 2, y)
    }
    g.shadowBlur = 0
    g.fillStyle = '#fff'
    g.fillText(text, c.width / 2, y)
  }, [text, size, line, color])
  return <canvas ref={canvas} className="block max-w-none" />
}

/** Vejen mod det sidste spørgsmål, som er størst og rødt. */
function Road({ number, total }: { number: number; total: number }) {
  return (
    <div className="flex items-center">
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

/** Står helt stille. */
function Big({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="flex h-[560px] w-[660px] flex-col items-center justify-center rounded-[50px] border-[7px] bg-black/85" style={{ borderColor: color }}>
      <span className="text-[56px] tracking-[0.12em] text-white">{label}</span>
      <span className="text-[340px] leading-[1.05]" style={{ color }}>
        {value}
      </span>
      <span className="text-[50px] tracking-[0.12em] text-white/80">POINT</span>
    </div>
  )
}
