import type { CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { standings, type Standing } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { POWERUP_KINDS, powerupsOf, WHEEL_FIELDS } from '../../core/wheel'
import { AnimatedNumber } from './AnimatedNumber'
import { IntroBackdrop } from './IntroBackdrop'
import { burst, confetti, flash, lasers, palms, synth } from './introStyle'
import { ramp, rnd, W, type G } from './roundIntros/draw'
import { TeamBadge } from './Scenes'
import { useScorePops } from './useScorePops'

/** Søjlernes højde: sidste plads og førerholdet. Resten ligger imellem. */
const PILLAR_MIN = 190
const PILLAR_MAX = 330

/** Pointtavlen: holdenes billeder står på neonsøjler, og førerholdet har kronen på. */
export function ScoreboardScene({ teams, events }: { teams: Team[]; events: ScoreEvent[] }) {
  const pops = useScorePops(teams, events)
  const rows = standings(teams, events)
  const n = rows.length
  const top = rows[0]?.score ?? 0
  const low = Math.min(0, ...rows.map((r) => r.score))
  const leaders = rows.filter((r) => r.rank === 1)
  const leader = leaders.length === 1 && n > 1 ? leaders[0].team : null
  const colW = Math.min(620, Math.floor((1800 - (n - 1) * 24) / Math.max(n, 1)))
  const photo = Math.min(350, colW - 24)

  return (
    <div className="absolute inset-0 overflow-hidden">
      <IntroBackdrop paint={paint} />
      <Sign />

      {n === 0 && <div className="absolute inset-x-0 top-[480px] text-center font-retro text-[44px] text-white/60">Ingen hold endnu</div>}

      <div className="absolute inset-x-[60px] bottom-0 flex items-end justify-center gap-6">
        <AnimatePresence>
          {rows.map((r, i) => (
            <Pillar
              key={r.team.id}
              row={r}
              index={i}
              width={colW}
              photo={photo}
              height={top > low ? PILLAR_MIN + (PILLAR_MAX - PILLAR_MIN) * ((r.score - low) / (top - low)) : PILLAR_MIN}
              crowned={r.team.id === leader?.id}
              pop={pops.filter((p) => p.team.id === r.team.id).at(-1)}
            />
          ))}
        </AnimatePresence>
      </div>
    </div>
  )
}

type PillarProps = { row: Standing; index: number; width: number; photo: number; height: number; crowned: boolean; pop?: { key: string; delta: number } }

function Pillar({ row: { team, score, rank }, index, width, photo, height, crowned, pop }: PillarProps) {
  // Orbitron er ca. 0,85 em bred pr. tegn. Lange navne må fylde to linjer.
  const words = team.name.split(/\s+/)
  const longest = Math.max(...words.map((w) => w.length), words.length > 1 ? Math.ceil(team.name.length / 2) + 1 : 0, 4)
  const nameSize = Math.max(20, Math.min(54, Math.floor(width / (longest * 0.85))))
  const numberSize = Math.min(150, Math.floor(width / 2.4))
  const icons = powerupsOf(team)

  return (
    <motion.div
      layout="position"
      className="relative flex shrink-0 flex-col items-center"
      style={{ width }}
      initial={{ y: 900 }}
      animate={{ y: 0 }}
      exit={{ y: 900 }}
      transition={{ type: 'spring', stiffness: 90, damping: 14, delay: 0.15 + index * 0.15, layout: { type: 'spring', stiffness: 70, damping: 14 } }}
    >
      {/* Billedet vipper i takt, og hopper, når holdet får point */}
      <motion.div key={pop?.key ?? 'rolig'} animate={pop ? { y: [0, -50, 0, -18, 0], scale: [1, 1.1, 1] } : {}} transition={{ duration: 0.9 }}>
        <motion.div
          className="relative"
          animate={{ y: [0, -10, 0], rotate: [-1.5, 1.5, -1.5] }}
          transition={{ duration: 2.4 + index * 0.3, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="rounded-3xl" style={{ boxShadow: `0 0 ${crowned ? 110 : 45}px ${crowned ? 14 : 0}px ${team.color}${crowned ? '' : '99'}` }}>
            <TeamBadge team={team} size={photo} />
          </div>
          {crowned && (
            <motion.div
              layoutId="krone"
              className="absolute inset-x-0 text-center leading-none"
              style={{ fontSize: photo * 0.34, top: -photo * 0.27 }}
              transition={{ type: 'spring', stiffness: 60, damping: 12 }}
            >
              👑
            </motion.div>
          )}
          <div
            className="absolute -bottom-5 -left-3 flex items-center justify-center rounded-full border-4 border-[#0b0614] font-retro font-black text-black"
            style={{ width: photo * 0.26 + 12, height: photo * 0.26 + 12, fontSize: photo * 0.15 + 6, background: ['#ffe14d', '#dbe4f0', '#ff9d5c'][rank - 1] ?? '#a99bc4' }}
          >
            {rank}
          </div>
          <AnimatePresence>
            {pop && (
              <motion.div
                key={pop.key}
                className={`absolute -top-6 -right-8 rounded-full border-4 border-[#0b0614] px-6 py-1 font-retro font-black text-black ${pop.delta > 0 ? 'bg-neon-yellow' : 'bg-red-400'}`}
                style={{ fontSize: Math.max(40, photo * 0.24) }}
                initial={{ scale: 0, rotate: -40 }}
                animate={{ scale: 1, rotate: 10 }}
                exit={{ scale: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 11 }}
              >
                {pop.delta > 0 ? `+${pop.delta}` : pop.delta}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      </motion.div>

      <div
        className="mt-7 mb-3 flex w-full items-end justify-center text-center font-retro leading-[1.15] font-black intro-neon"
        style={{ fontSize: nameSize, '--c': team.color } as CSSProperties}
      >
        <span className="line-clamp-2 max-w-full pb-[0.12em]">{team.name}</span>
      </div>

      <motion.div
        className="flex w-full flex-col items-center rounded-t-[36px] border-x-[10px] border-t-[10px] pt-4"
        style={{ borderColor: team.color, background: 'rgba(12,2,28,.88)', boxShadow: `0 0 50px ${team.color}88` }}
        initial={{ height: PILLAR_MIN }}
        animate={{ height }}
        transition={{ type: 'spring', stiffness: 80, damping: 13, delay: 0.3 }}
      >
        <div className="font-retro leading-none font-black intro-neon" style={{ fontSize: numberSize, '--c': team.color } as CSSProperties}>
          <AnimatedNumber value={score} />
        </div>
        {POWERUP_KINDS.some((k) => icons[k] > 0) && (
          <div className="mt-2 leading-none" style={{ fontSize: Math.min(44, width / 6) }}>
            {POWERUP_KINDS.map((k) => WHEEL_FIELDS[k].icon.repeat(icons[k])).join('')}
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

/** Introens solnedgang, der kører roligt videre, med konfetti først og fyrværkeri så længe tavlen er fremme. */
function paint(g: G, t: number) {
  synth(g, t, t * 0.6)
  palms(g, t * 0.12)
  lasers(g, t * 0.6, 0.45)
  confetti(g, t, 0.5, 150)
  for (let i = 0; i < 6; i++) burst(g, 120 + rnd(i + 60) * 1680, 120 + rnd(i + 70) * 330, ramp(t, 0.4 + i * 0.3, 1.1), 40, 360, i + 60)
  if (t > 3) {
    const k = Math.floor((t - 3) / 1.6)
    burst(g, 150 + rnd(k + 90) * (W - 300), 130 + rnd(k + 95) * 260, ((t - 3) % 1.6) / 1.2, 36, 300, k + 90)
  }
  flash(g, t, 0)
}

const BULBS = [
  ...Array.from({ length: 22 }, (_, i) => ({ x: 20 + (i * 960) / 22, y: 18 })),
  ...Array.from({ length: 3 }, (_, i) => ({ x: 980, y: 18 + (i * 120) / 3 })),
  ...Array.from({ length: 22 }, (_, i) => ({ x: 980 - (i * 960) / 22, y: 138 })),
  ...Array.from({ length: 3 }, (_, i) => ({ x: 20, y: 138 - (i * 120) / 3 })),
]

/** Skiltet fra introen med pærer hele vejen rundt. */
export const Sign = ({ text = 'STILLINGEN' }: { text?: string }) => (
  <motion.div className="absolute top-[16px] left-[460px] h-[156px] w-[1000px] rounded-[36px] border-[8px] border-neon-pink bg-[#0c021cee]" style={{ boxShadow: '0 0 60px #ff2bd6aa' }} initial={{ scale: 2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 18 }}>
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
