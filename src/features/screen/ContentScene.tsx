import { AnimatePresence, motion } from 'motion/react'
import type { LiveContent, LiveQuestion, LiveRoundIntro } from '../../core/content'
import { MediaView } from './MediaView'

export function ContentScene({ content }: { content: LiveContent | null }) {
  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-grid opacity-30" />
      </div>
      <AnimatePresence mode="wait">
        {content?.kind === 'round-intro' && <RoundIntro key={`intro-${content.roundId}`} c={content} />}
        {content?.kind === 'question' && <QuestionView key={`q-${content.questionId}`} q={content} />}
      </AnimatePresence>
    </div>
  )
}

function RoundIntro({ c }: { c: LiveRoundIntro }) {
  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center justify-center gap-10 px-[120px] text-center"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.05 }}
      transition={{ duration: 0.5 }}
    >
      <motion.div
        className="font-retro text-[72px] font-black tracking-[0.5em] neon-cyan"
        initial={{ y: -120, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ type: 'spring', stiffness: 120, damping: 14, delay: 0.1 }}
      >
        RUNDE {c.number}
      </motion.div>
      <motion.h1
        className="font-display leading-[1.05] neon-pink"
        style={{ fontSize: Math.min(170, Math.floor(1700 / (Math.max(6, c.title.length) * 0.85))) }}
        initial={{ scale: 0.3, opacity: 0 }}
        animate={{ scale: 1, opacity: [0, 1, 0.4, 1, 0.8, 1] }}
        transition={{ scale: { type: 'spring', stiffness: 90, damping: 12, delay: 0.35 }, opacity: { duration: 1.2, delay: 0.35 } }}
      >
        {c.title}
      </motion.h1>
      {c.subtitle && (
        <motion.p
          className="max-w-[1400px] font-retro text-[44px] text-white/85"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 1.1, duration: 0.6 }}
        >
          {c.subtitle}
        </motion.p>
      )}
    </motion.div>
  )
}

function QuestionView({ q }: { q: LiveQuestion }) {
  const hasMedia = !!q.media
  const promptSize = hasMedia ? (q.prompt.length > 80 ? 44 : 56) : q.prompt.length > 120 ? 64 : q.prompt.length > 60 ? 80 : 100

  return (
    <motion.div
      className="absolute inset-0 flex flex-col px-[90px] pt-[50px] pb-[60px]"
      initial={{ opacity: 0, x: 120 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -120 }}
      transition={{ type: 'spring', stiffness: 110, damping: 20 }}
    >
      <div className="flex items-center justify-between font-retro text-[34px] font-bold">
        <span className="neon-cyan">{q.roundTitle}</span>
        <span className="flex items-center gap-6">
          <span className="text-white/70">
            {q.number} / {q.total}
          </span>
          <span className="rounded-full border-2 border-neon-yellow px-6 py-1 text-neon-yellow">
            {q.points} POINT
          </span>
        </span>
      </div>

      <div className={`flex flex-1 flex-col items-center gap-8 ${hasMedia ? 'justify-start pt-6' : 'justify-center'}`}>
        {q.prompt && (
          <h2 className="max-w-[1650px] text-center font-sans leading-tight font-extrabold text-white" style={{ fontSize: promptSize }}>
            {q.prompt}
          </h2>
        )}
        {hasMedia && <MediaView q={q} width={q.answer !== null ? 1000 : q.clues.length ? 1100 : 1300} height={q.answer !== null ? 500 : q.clues.length ? 560 : 620} />}
        {q.clues.length > 0 && q.answer === null && (
          <div className="flex flex-wrap justify-center gap-5">
            <AnimatePresence>
              {q.clues.map((c, i) => (
                <motion.div
                  key={i}
                  className="rounded-2xl border-2 border-neon-purple bg-black/70 px-8 py-4 font-retro text-[40px] font-bold text-white shadow-[0_0_30px_#a855f777]"
                  initial={{ opacity: 0, scale: 0.4, y: 30 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 16 }}
                >
                  <span className="mr-3 text-neon-purple">{i + 1}.</span>
                  {c}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
        <AnimatePresence>
          {q.answer !== null && (
            <motion.div
              initial={{ opacity: 0, y: 60, scale: 0.7 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="max-w-[1700px] rounded-3xl border-4 border-neon-yellow bg-black/90 px-16 py-5 text-center shadow-[0_0_80px_#ffe14d88]"
            >
              <div className="font-retro text-[28px] font-bold tracking-[0.4em] text-neon-yellow">SVAR</div>
              <div className="font-retro text-[72px] leading-tight font-black text-white">{q.answer || '—'}</div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  )
}
