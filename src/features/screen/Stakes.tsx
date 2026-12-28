import { motion } from 'motion/react'
import { gain, type LiveQuestion, type LiveRoundIntro } from '../../core/content'
import { introSeconds } from '../../core/music'
import { useSongOver } from '../../core/useIntroOver'

/** Hvad er på spil? Rigtigt og forkert side om side, når et forkert svar koster point. */
export function Stakes({ q }: { q: LiveQuestion }) {
  return (
    <span className="flex gap-4 text-[38px] font-black whitespace-nowrap">
      <span className="rounded-full border-4 border-[#39ff88] bg-black/80 px-6 py-1 text-[#39ff88]">RIGTIGT +{gain(q)}</span>
      <span className="rounded-full border-4 border-[#ff4d6d] bg-[#ff4d6d] px-6 py-1 text-black">FORKERT −{q.penalty}</span>
    </span>
  )
}

/** Kommer frem, når rundens intro er slut, og hosten forklarer reglerne. */
export function PenaltyBanner({ intro, cost }: { intro: LiveRoundIntro; cost: string }) {
  const over = useSongOver(intro.startedAt ?? 0, introSeconds(intro))
  if (!over) return null
  return (
    <motion.div
      className="absolute inset-x-0 bottom-[4px] flex justify-center"
      initial={{ y: 200, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 150, damping: 16 }}
      data-penalty-banner
    >
      <div className="rounded-full border-4 border-[#ff4d6d] bg-black/90 px-12 py-2 font-retro text-[42px] font-black whitespace-nowrap text-white shadow-[0_0_60px_#ff4d6d99]">
        FORKERT SVAR KOSTER <span className="text-[#ff4d6d]">{cost} POINT</span>
      </div>
    </motion.div>
  )
}
