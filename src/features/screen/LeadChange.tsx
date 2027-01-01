import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import { scoresHidden, showsScoreBar } from '../../core/feedback'
import { leadChange, type LeadChange as Change } from '../../core/lead'
import type { LiveState, ScoreEvent, Team } from '../../core/types'
import { Belt } from './Belt'
import { TeamBadge } from './Scenes'
import { playFx } from './sound'

/** Pointene og deres lyd skal ses og høres først. På hjulet skal feltet også kunne læses. */
const WAIT_MS = 1500
const WAIT_WHEEL_MS = 3000
/** Efter "Tiden er gået" og hornet. */
const WAIT_CLOCK_MS = 2500
const SHOW_MS = 4600
/** Ældre point er først hentet nu (genindlæsning eller net, der har været væk). */
const FRESH_MS = 20_000

/** Effekten, når et andet hold overtager føringen. Venter, hvis uret kører, og kommer ikke under introer. */
export function LeadChange({ teams, events, live, slam = false }: { teams: Team[]; events: ScoreEvent[]; live: LiveState; /** Body Slam-udgaven: det gamle førerhold bliver løftet og smækket i måtten. */ slam?: boolean }) {
  const seen = useRef<Set<string> | null>(null)
  const [waiting, setWaiting] = useState<string | null>(null)
  const [shown, setShown] = useState<string | null>(null)
  const change = leadChange(teams, events)
  const id = change?.id ?? null
  const at = change?.at ?? 0
  // Føringen er hemmelig i finalen. Et skift dér bliver heller ikke vist senere.
  const allowed = live.isLive && !scoresHidden(live) && (live.scene === 'scoreboard' || showsScoreBar(live, teams))
  const clockEnds = live.scene === 'content' && live.content?.kind === 'timer' ? live.content.endsAt : null
  const wait = live.scene === 'wheel' ? WAIT_WHEEL_MS : WAIT_MS

  useEffect(() => {
    seen.current ??= new Set(id ? [id] : [])
    setWaiting(id && !seen.current.has(id) && Date.now() - at < FRESH_MS ? id : null)
  }, [id, at])

  useEffect(() => {
    if (!waiting) return
    if (!allowed) {
      seen.current?.add(waiting)
      setWaiting(null)
      return
    }
    const clock = clockEnds === null ? 0 : clockEnds - Date.now() + WAIT_CLOCK_MS
    const timer = setTimeout(() => {
      seen.current?.add(waiting)
      setWaiting(null)
      setShown(waiting)
      playFx('foering')
    }, Math.max(wait, clock))
    return () => clearTimeout(timer)
  }, [waiting, allowed, clockEnds, wait])

  useEffect(() => {
    if (!shown) return
    const timer = setTimeout(() => setShown(null), SHOW_MS)
    return () => clearTimeout(timer)
  }, [shown])

  // Fortrydes pointene, eller bliver der lige, forsvinder effekten med det samme.
  return <AnimatePresence>{change && shown === change.id && allowed && <Overtaking key={change.id} change={change} slam={slam} />}</AnimatePresence>
}

// Tiderne passer med lyden: scripts/make-lead-sound.py.
const HIT = 1
const CROWNED = 1.52
/** Kronens tur er delt op, så den hopper af ved slaget og lander på det nye førerhold. */
const FLIGHT = [0, HIT, (HIT + CROWNED) / 2, CROWNED, CROWNED + 0.12, CROWNED + 0.25].map((t) => t / (CROWNED + 0.25))
const OLD = 330
const NEW = 440
const STREAKS = Array.from({ length: 14 }, (_, i) => ({ top: 170 + ((i * 263) % 720), width: 420 + ((i * 131) % 520), delay: 0.45 + ((i * 7) % 10) * 0.035, white: i % 3 === 0 }))
const SPARKS = Array.from({ length: 28 }, (_, i) => {
  const a = (i / 28) * Math.PI * 2
  const far = 430 + ((i * 97) % 330)
  return { x: Math.cos(a) * far * 1.3, y: Math.sin(a) * far * 0.8, turn: (i * 83) % 540, gold: i % 2 === 0 }
})

/** Det gamle førerhold bliver løftet op på hovedet og hamret ned i gulvet på slaget. Så ligger det fladt med revner under sig. */
function Slammed({ team }: { team: Team }) {
  const end = HIT + 0.5
  const at = (s: number) => s / end
  return (
    <>
      <motion.svg className="absolute" style={{ left: 250, top: 235 }} width={760} height={220} viewBox="-380 -110 760 220" initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: HIT, duration: 0.12 }}>
        <g fill="none" stroke={team.color} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round">
          <path d="M-60 0 L-150 -28 L-210 -8 L-340 -44 M-70 24 L-180 52 L-250 40 L-330 78 M60 0 L150 -34 L230 -12 L350 -50 M70 26 L170 46 L230 82 L340 70 M0 40 L-14 76 L12 104" />
        </g>
      </motion.svg>
      <motion.div
        className="absolute"
        style={{ left: -OLD / 2, top: -OLD / 2, width: OLD }}
        initial={{ scale: 0.6 }}
        animate={{ x: [0, 0, 60, 630, 630, 630], y: [0, 0, -330, 250, 190, 250], rotate: [0, 0, 160, 180, 176, 180], scaleX: [0.6, 1, 1, 1.25, 1, 1.05], scaleY: [0.6, 1, 1, 0.3, 0.55, 0.45] }}
        transition={{ duration: end, times: [0, at(0.22), at(0.66), at(HIT), at(HIT + 0.2), 1], ease: ['easeOut', 'easeOut', 'easeIn', 'easeOut', 'easeIn'] }}
      >
        <TeamBadge team={team} size={OLD} />
      </motion.div>
      <motion.div className="absolute w-[620px] truncate text-center text-[40px]" style={{ left: 320, top: 60, color: team.color }} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: HIT + 0.3 }}>
        💫 {team.name} 💫
      </motion.div>
    </>
  )
}

/** Udfordreren kommer drønende, skubber førerholdet væk og tager kronen. Kun flytning og gennemsigtighed animeres, så det ikke hakker. */
function Overtaking({ change: { from, to, score }, slam }: { change: Change; slam: boolean }) {
  // Orbitron er ca. 0,85 em bred pr. tegn.
  const nameSize = Math.max(44, Math.min(110, Math.floor(1700 / (to.name.length * 0.85))))
  const pop = { delay: HIT, type: 'spring', stiffness: 260, damping: 15 } as const
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 z-30 overflow-hidden bg-[#07030df4] font-retro font-black"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      data-lead-change
    >
      <motion.div
        className="absolute inset-0"
        style={{ background: `radial-gradient(circle at 50% 46%, ${to.color}aa, transparent 62%)` }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 1, 0.55] }}
        transition={{ delay: HIT, duration: 0.9 }}
      />
      {STREAKS.map((s, i) => (
        <motion.div
          key={i}
          className="absolute left-0 h-[8px] rounded-full"
          style={{ top: s.top, width: s.width, background: `linear-gradient(90deg, transparent, ${s.white ? '#ffffff' : to.color})` }}
          initial={{ x: -1000 }}
          animate={{ x: 2000 }}
          transition={{ delay: s.delay, duration: 0.5, ease: 'linear' }}
        />
      ))}

      <motion.div
        className="absolute inset-x-0 top-[50px] text-center text-[92px] leading-none whitespace-nowrap neon-pink"
        initial={{ opacity: 0, scale: 2.2 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ ...pop, opacity: { delay: HIT, duration: 0.08 } }}
      >
        {slam ? 'BODY SLAM!' : 'FØRINGEN SKIFTER!'}
      </motion.div>

      <div className="absolute top-[530px] left-1/2">
        {/* Det gamle førerhold */}
        {slam ? <Slammed team={from} /> : <motion.div
          className="absolute"
          style={{ left: -OLD / 2, top: -OLD / 2, width: OLD }}
          initial={{ scale: 0.6, x: 0, y: 0, rotate: 0 }}
          animate={{ scale: [0.6, 1, 1, 0.62], x: [0, 0, 0, 640], y: [0, 0, 0, 130], rotate: [0, 0, 0, 14], opacity: [1, 1, 1, 0.6] }}
          transition={{ duration: HIT + 0.45, times: [0, 0.17, HIT / (HIT + 0.45), 1], ease: ['easeOut', 'linear', 'easeOut'] }}
        >
          <TeamBadge team={from} size={OLD} />
          <div className="absolute top-full left-1/2 mt-5 w-[700px] -translate-x-1/2 truncate text-center text-[52px]" style={{ color: from.color }}>
            {from.name}
          </div>
        </motion.div>}

        {/* Udfordreren */}
        <motion.div
          className="absolute rounded-3xl"
          style={{ left: -NEW / 2, top: -NEW / 2, width: NEW, boxShadow: `0 0 90px 10px ${to.color}` }}
          initial={{ x: -1500, rotate: -8 }}
          animate={slam ? { x: [-1500, -40, -40, 0], rotate: [-8, 0, 10, 0], y: [0, 0, 0, 0] } : { x: [-1500, 0, 46, 0], rotate: [-8, -8, 3, 0] }}
          transition={slam ? { duration: HIT + 0.35, times: [0, 0.24, 0.76, 1], ease: ['easeIn', 'easeInOut', 'easeOut'] } : { delay: HIT - 0.32, duration: 0.8, times: [0, 0.4, 0.6, 1], ease: ['easeIn', 'easeOut', 'easeInOut'] }}
        >
          <TeamBadge team={to} size={NEW} />
        </motion.div>

        {SPARKS.map((s, i) => (
          <motion.div
            key={i}
            className="absolute h-[14px] w-[30px] rounded-sm"
            style={{ background: s.gold ? '#ffe14d' : to.color }}
            initial={{ x: 0, y: -NEW / 2, opacity: 0 }}
            animate={{ x: s.x, y: [-NEW / 2, s.y - 160, s.y + 160], rotate: s.turn, opacity: [0, 1, 1, 0] }}
            transition={{ delay: CROWNED, duration: 1.5, ease: 'easeOut', opacity: { delay: CROWNED, duration: 1.5, times: [0, 0.03, 0.55, 1] } }}
          />
        ))}

        <motion.div
          className="absolute w-[300px] text-center text-[190px] leading-none"
          style={{ left: -150, top: -190 }}
          initial={{ y: -OLD / 2 + 40, scale: 0.8 }}
          animate={{
            y: [-OLD / 2 + 40, -OLD / 2 + 40, -NEW / 2 - 130, -NEW / 2 + 40, -NEW / 2 + 15, -NEW / 2 + 40],
            rotate: [0, 0, 200, 360, 360, 360],
            scale: [0.8, 0.8, 1.15, 1, 1, 1],
          }}
          transition={{ duration: CROWNED + 0.25, times: FLIGHT, ease: ['linear', 'easeOut', 'easeIn', 'easeOut', 'easeIn'] }}
        >
          {slam ? <Belt width={430} style={{ margin: '24px 0 0 -65px' }} className="max-w-none" /> : '👑'}
        </motion.div>
      </div>

      <motion.div
        className="absolute inset-x-0 top-[800px] text-center"
        initial={{ opacity: 0, y: 160 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ ...pop, delay: CROWNED, opacity: { delay: CROWNED, duration: 0.1 } }}
      >
        <div className="truncate px-[60px] leading-tight" style={{ color: to.color, fontSize: nameSize, textShadow: '0 6px 0 #07030d' }}>
          {to.name}
        </div>
        <div className="mt-2 text-[56px] leading-tight text-white">{slam ? 'tager bæltet og fører' : 'fører nu'} med {score} point</div>
      </motion.div>
    </motion.div>
  )
}
