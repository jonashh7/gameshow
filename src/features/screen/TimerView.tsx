import { motion } from 'motion/react'
import { useEffect, useRef } from 'react'
import type { LiveTimer } from '../../core/content'
import { formatTimer, useTimerLeft } from '../../core/useTimerLeft'
import type { Team } from '../../core/types'
import { EXTRA_TIME_MS } from '../../core/wheel'
import { PerkGiven } from './PerkGiven'
import { TeamBadge } from './Scenes'
import { horn, tick } from './sound'
import { STARTS } from './starts'

const R = 330
const CIRCUMFERENCE = 2 * Math.PI * R

/** Nedtælling på storskærmen. De sidste 5 sekunder tikker, og til sidst lyder et horn. */
export function TimerView({ t, team, teams }: { t: LiveTimer; team: Team | null; teams: Team[] }) {
  const left = useTimerLeft(t)
  const running = t.endsAt !== null
  const done = left === 0
  const seconds = Math.ceil(left / 1000)
  const hot = seconds <= 10
  const color = hot ? '#ff3b5c' : seconds <= 20 ? '#ffe14d' : '#00f0ff'

  const last = useRef(seconds)
  useEffect(() => {
    const before = last.current
    last.current = seconds
    if (!running || seconds >= before) return
    if (seconds === 0) horn()
    else if (seconds <= 5) tick()
  }, [seconds, running])

  return (
    <motion.div
      className="absolute inset-0 flex flex-col items-center px-[90px] pt-[50px]"
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
    >
      <h1 className="font-retro text-[76px] leading-none font-black neon-pink">{t.roundTitle}</h1>
      {t.subtitle && <p className="mt-5 font-retro text-[36px] text-white/80">{t.subtitle}</p>}

      {team && (
        <motion.div
          key={`${team.id}-${t.turn}`}
          className="absolute top-[330px] left-[70px] flex w-[480px] flex-col items-center gap-6 text-center font-retro font-black"
          initial={{ opacity: 0, x: -160 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ type: 'spring', stiffness: 140, damping: 16 }}
        >
          <TeamBadge team={team} size={220} />
          {/* Orbitron er ca. 0,85 em bred pr. tegn. */}
          <div className="max-w-full truncate leading-tight" style={{ color: team.color, textShadow: `0 0 24px ${team.color}`, fontSize: Math.max(28, Math.min(60, Math.floor(480 / (team.name.length * 0.85)))) }}>
            {team.name}
          </div>
          {t.extra && <div className="rounded-full border-4 border-neon-yellow px-7 py-2 text-[34px] text-neon-yellow">⏱️ +{EXTRA_TIME_MS / 1000} SEK.</div>}
          {t.why && <div className="font-sans text-[34px] leading-tight font-bold text-neon-yellow">{STARTS[t.why]}</div>}
        </motion.div>
      )}

      <div className="relative mt-8 flex size-[760px] items-center justify-center">
        <svg viewBox="0 0 760 760" className="absolute inset-0 -rotate-90">
          <circle cx="380" cy="380" r={R} fill="#0b0614cc" stroke="#ffffff1a" strokeWidth="34" />
          <circle
            cx="380"
            cy="380"
            r={R}
            fill="none"
            stroke={color}
            strokeWidth="34"
            strokeLinecap="round"
            strokeDasharray={CIRCUMFERENCE}
            strokeDashoffset={CIRCUMFERENCE * (1 - left / t.totalMs)}
            opacity={done ? 0 : 1}
            style={{ filter: `drop-shadow(0 0 18px ${color})`, transition: 'stroke-dashoffset 120ms linear' }}
          />
        </svg>
        {done ? (
          <motion.div
            className="relative font-retro text-[96px] leading-tight font-black text-center whitespace-nowrap"
            style={{ color, textShadow: `0 0 50px ${color}` }}
            initial={{ scale: 0.3 }}
            animate={{ scale: [0.3, 1.25, 1], rotate: [0, -6, 6, -3, 0] }}
            transition={{ duration: 0.7 }}
          >
            TIDEN
            <br />
            ER GÅET!
          </motion.div>
        ) : (
          <motion.div
            key={running && hot ? seconds : 'rolig'}
            className="relative font-retro text-[180px] leading-none font-black tabular-nums"
            style={{ color, textShadow: `0 0 40px ${color}` }}
            initial={running && hot ? { scale: 1.3 } : false}
            animate={{ scale: 1 }}
            transition={{ duration: 0.3 }}
          >
            {formatTimer(left)}
          </motion.div>
        )}
        {!running && !done && (
          <div className="absolute bottom-[175px] font-retro text-[38px] tracking-[0.3em] text-white/70">
            {left < t.totalMs ? 'PAUSE' : 'KLAR?'}
          </div>
        )}
      </div>
      <PerkGiven teams={teams} hidden={running && !done} />
    </motion.div>
  )
}
