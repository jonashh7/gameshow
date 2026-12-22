import { AnimatePresence, motion } from 'motion/react'
import { standings, type Standing } from '../../core/scores'
import type { ScoreEvent, Team } from '../../core/types'
import { powerupsOf, WHEEL_FIELDS } from '../../core/wheel'
import { AnimatedNumber } from './AnimatedNumber'
import { Burst } from './Burst'
import { usePreview } from './preview'
import { TeamBadge } from './Scenes'
import { useScorePops } from './useScorePops'

const PARTY = ['#ff2bd6', '#00f0ff', '#ffe14d', '#a855f7', '#39ff88']
/** Søjlernes højde: sidste plads og førerholdet. Resten ligger imellem. */
const PILLAR_MIN = 190
const PILLAR_MAX = 330

/** Pointtavlen: holdenes billeder står på neonsøjler, og førerholdet har kronen på. */
export function ScoreboardScene({ teams, events }: { teams: Team[]; events: ScoreEvent[] }) {
  const preview = usePreview()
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
      <div className="synth-bg">
        <div className="synth-grid opacity-40" />
      </div>
      <Spotlights color={leader?.color} />
      {!preview && <Confetti />}

      <div className="absolute inset-x-0 top-[38px] flex items-center justify-center gap-10">
        <Bulbs />
        <h1 className="font-display text-[104px] leading-none neon-pink">STILLING</h1>
        <Bulbs />
      </div>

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
      {!preview && n > 0 && <Burst />}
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
        className="mt-7 mb-3 flex w-full items-end justify-center text-center font-retro leading-[1.15] font-black text-white"
        style={{ fontSize: nameSize, textShadow: `0 0 12px ${team.color}, 0 0 34px ${team.color}` }}
      >
        <span className="line-clamp-2 max-w-full pb-[0.12em]">{team.name}</span>
      </div>

      <motion.div
        className="flex w-full flex-col items-center rounded-t-3xl border-x-4 border-t-4 pt-3"
        style={{ borderColor: team.color, background: `linear-gradient(180deg, ${team.color}bb, ${team.color}22 85%)`, boxShadow: `0 0 50px ${team.color}77, inset 0 0 40px ${team.color}66` }}
        initial={{ height: PILLAR_MIN }}
        animate={{ height }}
        transition={{ type: 'spring', stiffness: 80, damping: 13, delay: 0.3 }}
      >
        <div className="font-retro leading-none font-black text-white" style={{ fontSize: numberSize, textShadow: '0 5px 0 #0b0614, 0 0 24px #0b0614' }}>
          <AnimatedNumber value={score} />
        </div>
        {(icons.double > 0 || icons.second > 0) && (
          <div className="mt-2 leading-none" style={{ fontSize: Math.min(44, width / 6) }}>
            {WHEEL_FIELDS.double.icon.repeat(icons.double)}
            {WHEEL_FIELDS.second.icon.repeat(icons.second)}
          </div>
        )}
      </motion.div>
    </motion.div>
  )
}

/** Diskolys, der fejer hen over scenen. */
function Spotlights({ color }: { color?: string }) {
  return (
    <>
      {[color ?? '#ff2bd6', '#00f0ff', '#a855f7', '#ffe14d'].map((c, i) => (
        <motion.div
          key={i}
          className="absolute -top-[120px] h-[1500px] w-[420px] origin-top"
          style={{ left: 180 + i * 390, background: `linear-gradient(180deg, ${c}66, transparent 80%)`, clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)' }}
          animate={{ rotate: i % 2 ? [22, -22, 22] : [-22, 22, -22] }}
          transition={{ duration: 7 + i * 1.3, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </>
  )
}

/** Blinkende pærer på hver side af overskriften. */
function Bulbs() {
  return (
    <div className="flex gap-5">
      {PARTY.map((c, i) => (
        <motion.span
          key={c}
          className="size-6 rounded-full"
          style={{ background: c, boxShadow: `0 0 24px 5px ${c}` }}
          animate={{ opacity: [1, 0.2, 1], scale: [1.15, 0.8, 1.15] }}
          transition={{ duration: 1, repeat: Infinity, delay: i * 0.2 }}
        />
      ))}
    </div>
  )
}

/** Stille konfettiregn, så længe tavlen er fremme. */
function Confetti() {
  return (
    <div className="pointer-events-none absolute inset-0">
      {Array.from({ length: 36 }, (_, i) => (
        <motion.div
          key={i}
          className="absolute -top-8 rounded-sm"
          style={{ left: `${(i * 37) % 100}%`, width: 12 + (i % 3) * 6, height: 8 + (i % 2) * 6, background: PARTY[i % PARTY.length] }}
          animate={{ y: [0, 1140], x: [0, i % 2 ? 70 : -70, 0], rotate: [0, 360 * (i % 2 ? 2 : -2)] }}
          transition={{ duration: 6 + (i % 7), repeat: Infinity, ease: 'linear', delay: -((i * 1.7) % 12) }}
        />
      ))}
    </div>
  )
}
