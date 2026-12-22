import { AnimatePresence, motion } from 'motion/react'
import { QRCodeSVG } from 'qrcode.react'
import { MAX_TEAMS, type Team } from '../../core/types'
import { TeamBadge } from './Scenes'

/**
 * Vises, før showet går live. Quizzens navn må IKKE stå her: det afsløres først i introen.
 * Holdene dukker op, efterhånden som de bliver oprettet fra telefonerne.
 */
export function WaitingScene({ showId, teams, signup }: { showId: string; teams: Team[]; signup: boolean }) {
  const showQr = signup && teams.length < MAX_TEAMS
  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const url = `${window.location.origin}${import.meta.env.BASE_URL}hold/${showId}`
  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        {!showQr && teams.length === 0 && <div className="synth-sun" />}
        <div className="synth-grid opacity-50" />
      </div>

      <div className="absolute inset-x-[90px] top-[60px] bottom-[150px] flex items-center justify-center gap-[90px]">
        {showQr && (
          <div className="flex shrink-0 flex-col items-center gap-8 text-center">
            <h1 className="font-retro text-[72px] leading-none font-black neon-pink">OPRET JERES HOLD</h1>
            <div className="rounded-[36px] bg-white p-9 shadow-[0_0_90px_#00f0ffaa]">
              <QRCodeSVG value={url} size={480} level="M" />
            </div>
            <p className="font-retro text-[34px] font-bold text-white/90">Scan koden med kameraet på telefonen</p>
          </div>
        )}
        {sorted.length > 0 && <TeamGrid teams={sorted} wide={!showQr} />}
      </div>

      <motion.div
        className="absolute inset-x-0 bottom-[60px] text-center font-retro text-[40px] tracking-[0.4em] text-white/85"
        animate={{ opacity: [0.35, 1, 0.35] }}
        transition={{ duration: 2.4, repeat: Infinity }}
      >
        SHOWET STARTER SNART
      </motion.div>
    </div>
  )
}

function TeamGrid({ teams, wide }: { teams: Team[]; wide: boolean }) {
  const cols = teams.length <= (wide ? 3 : 2) ? (wide ? teams.length : 1) : wide ? 4 : 2
  const rows = Math.ceil(teams.length / cols)
  const badge = Math.min(wide ? 380 : 270, Math.floor(820 / rows) - 110)
  const colW = Math.floor(((wide ? 1740 : 800) - (cols - 1) * 40) / cols)
  return (
    <div className="grid justify-items-center gap-10" style={{ gridTemplateColumns: `repeat(${cols}, ${colW}px)` }}>
      <AnimatePresence>
        {teams.map((t) => (
          <motion.div
            key={t.id}
            className="flex w-full flex-col items-center gap-4"
            initial={{ opacity: 0, scale: 0.2, rotate: -12 }}
            animate={{ opacity: 1, scale: 1, rotate: 0 }}
            exit={{ opacity: 0, scale: 0.5 }}
            transition={{ type: 'spring', stiffness: 170, damping: 13 }}
          >
            <div className="rounded-2xl" style={{ boxShadow: `0 0 60px ${t.color}` }}>
              <TeamBadge team={t} size={badge} />
            </div>
            <div
              className="max-w-full truncate font-retro leading-tight font-black"
              // Orbitron er ca. 0,85 em bred pr. tegn.
              style={{ color: t.color, textShadow: `0 0 24px ${t.color}`, fontSize: Math.max(24, Math.min(54, Math.floor(colW / (t.name.length * 0.85)))) }}
            >
              {t.name}
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
