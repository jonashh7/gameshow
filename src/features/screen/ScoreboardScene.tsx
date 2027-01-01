import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState, type CSSProperties } from 'react'
import { BANG, FIRST_POP, pours, SHAKE_END, SHAKE_FROM } from '../../core/champagne'
import { useSongOver } from '../../core/useIntroOver'
import type { ScoreEvent, Team } from '../../core/types'
import { columns, createChampagne } from './champagneArt'
import { IntroBackdrop } from './IntroBackdrop'
import { createRing } from './ringArt'
import { useScorePops } from './useScorePops'

/**
 * Stillingen: hvert hold er etiketten på en champagneflaske, og proppen svæver på strålen ud for holdets point.
 * Med `startedAt` bliver flaskerne først rystet og åbnet. Scenen bliver stående bagefter, så der ikke er noget skift.
 */
export function ScoreboardScene({ startedAt = null, teams, events, ring = false }: { startedAt?: number | null; teams: Team[]; events: ScoreEvent[]; /** Body Slam-udgaven: holdene slås i ringen i stedet. */ ring?: boolean }) {
  const show = startedAt !== null
  const [champagne] = useState(() => {
    const c = ring ? createRing(show) : createChampagne(show)
    c.update(teams, events)
    return c
  })
  useEffect(() => champagne.update(teams, events), [champagne, teams, events])
  const shaking = useSongOver(startedAt, SHAKE_FROM)
  const quiet = useSongOver(startedAt, SHAKE_END)
  const popped = useSongOver(startedAt, BANG + 1.6)
  const rows = pours(teams, events)
  const tied = rows.length > 1 && rows.every((r) => r.leads)
  const evenOut = useSongOver(startedAt, FIRST_POP + 1.6)
  const done = !show || popped || (tied && evenOut)

  return (
    <div className="absolute inset-0 overflow-hidden bg-[#0b0221]">
      <IntroBackdrop startedAt={startedAt ?? undefined} paint={champagne.paint} />
      {done && <Sign text={tied ? 'HELT LIGE!' : 'STILLINGEN'} />}
      <AnimatePresence>
        {shaking && !quiet && (
          <motion.div
            key="ryst"
            className="absolute inset-x-0 top-[40px] text-center font-retro text-[150px] leading-none font-black intro-neon"
            style={{ '--c': '#ffe14d' } as CSSProperties}
            initial={{ scale: 2.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1, x: [0, -14, 12, -10, 14, 0] }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18, x: { duration: 0.3, repeat: Infinity, ease: 'linear' } }}
          >
            {ring ? 'KAMP!' : 'RYST!'}
          </motion.div>
        )}
      </AnimatePresence>
      {teams.length === 0 && <div className="absolute inset-x-0 top-[480px] text-center font-retro text-[44px] text-white/60">Ingen hold endnu</div>}
      {done && <Pops teams={teams} events={events} order={rows.map((r) => r.team.id)} ring={ring} />}
    </div>
  )
}

/** Giver hosten point, mens stillingen er fremme, ses det på flasken, og proppen flytter sig. */
function Pops({ teams, events, order, ring }: { teams: Team[]; events: ScoreEvent[]; order: string[]; ring: boolean }) {
  const pops = useScorePops(teams, events)
  const { size, x } = columns(order.length)
  return (
    <AnimatePresence>
      {pops.map((p) => (
        <motion.div
          key={p.key}
          className={`absolute rounded-full border-4 border-[#0b0614] px-6 py-1 font-retro font-black text-black ${p.delta > 0 ? 'bg-neon-yellow' : 'bg-red-400'}`}
          style={{ left: x(order.indexOf(p.team.id)) + 90 * size, top: ring ? 850 : 990 - 450 * size, fontSize: 34 + 34 * size }}
          initial={{ scale: 0, rotate: -40 }}
          animate={{ scale: 1, rotate: 10 }}
          exit={{ scale: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 11 }}
        >
          {p.delta > 0 ? `+${p.delta}` : p.delta}
        </motion.div>
      ))}
    </AnimatePresence>
  )
}

const BULBS = [
  ...Array.from({ length: 22 }, (_, i) => ({ x: 20 + (i * 960) / 22, y: 18 })),
  ...Array.from({ length: 3 }, (_, i) => ({ x: 980, y: 18 + (i * 120) / 3 })),
  ...Array.from({ length: 22 }, (_, i) => ({ x: 980 - (i * 960) / 22, y: 138 })),
  ...Array.from({ length: 3 }, (_, i) => ({ x: 20, y: 138 - (i * 120) / 3 })),
]

/** Skiltet fra introen med pærer hele vejen rundt. */
const Sign = ({ text }: { text: string }) => (
  <motion.div className="absolute top-[14px] left-[460px] h-[156px] w-[1000px] origin-top rounded-[36px] border-[8px] border-neon-pink bg-[#0c021cee]" style={{ boxShadow: '0 0 60px #ff2bd6aa' }} initial={{ scale: 1.6, opacity: 0 }} animate={{ scale: 0.72, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
    <div className="absolute -inset-[8px]">
      {[0, 1, 2].map((group) => (
        <motion.div key={group} className="absolute inset-0" animate={{ opacity: [1, 1, 0.2, 0.2] }} transition={{ duration: 0.9, times: [0, 0.62, 0.66, 1], delay: group * 0.3, repeat: Infinity }}>
          {BULBS.map((b, i) => i % 3 === group && <span key={i} className="absolute size-[18px] -translate-1/2 rounded-full bg-[#fff7cf]" style={{ left: b.x, top: b.y, boxShadow: '0 0 16px 3px #ffe14d' }} />)}
        </motion.div>
      ))}
    </div>
    <div className="absolute inset-0 flex items-center justify-center font-retro text-[84px] leading-none font-black intro-neon" style={{ '--c': '#ffe14d' } as CSSProperties}>{text}</div>
  </motion.div>
)
