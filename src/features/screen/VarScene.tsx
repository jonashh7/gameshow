import { AnimatePresence, motion, useIsPresent } from 'motion/react'
import { useEffect, useState, type ReactNode } from 'react'
import { scoresHidden, showsScoreBar } from '../../core/feedback'
import type { LiveState, ScoreEvent, Team } from '../../core/types'
import { verdictOf, type Verdict } from '../../core/varCheck'
import { ContentScene } from './ContentScene'
import { TeamBadge } from './Scenes'
import { ScoreBar } from './ScoreBar'
import { ScoreboardScene } from './ScoreboardScene'
import { SecretScores } from './SecretScores'
import { Mugshot } from './Mugshot'
import { startVarSound } from './sound'
import { STAGE_H, STAGE_W } from './Stage'
import { WheelScene } from './WheelScene'

const GREEN = '#39ff88'
const RED = '#ff3b5c'
const PINK = '#ff2bd6'
const CYAN = '#00f0ff'
const YELLOW = '#ffe14d'

/** VAR-skiltet fylder skærmen, før storskærmen kommer frem. */
const SIGN = 1.35
/** Her siger stemmen "Dommeren gennemgår nu situationen": VAR_VOICE_AT.tjek i sound.ts + 3,8 sekunder inde i filen. */
const LINE_2_AT = 4.8
/** Ét gennemløb af situationen. Går op med musikken, der gentages på 8 sekunder. */
const LOOP = 8

/** Tiderne følger stemmen: hvornår den siger "Protesten er", selve ordet (hit) og resten. Passer med VAR_VOICE_AT i sound.ts og scripts/make-var-sounds.py. */
const RULINGS = {
  medhold: { color: GREEN, word: 'GODKENDT', protest: 2.65, hit: 3.92, more: [] },
  afvist: { color: RED, word: 'AFVIST', protest: 2.92, hit: 4.17, more: [{ text: 'HOLDET BEDES TRÆKKE VEJRET DYBT', at: 5.6 }, { text: 'OG FINDE DET GODE HUMØR FREM', at: 7.43 }] },
}

type Props = { live: LiveState; teams: Team[]; events: ScoreEvent[] }

/**
 * Værtens nødknap mod brok. Det, der var på skærmen, bliver vist igen og igen på en storskærm i studiet,
 * mens værten taler med holdene, til hosten trykker Medhold eller Afvist. Værten er selv dommeren, så der er ingen på skærmen.
 */
export function VarScene(props: Props) {
  const verdict = verdictOf(props.live.scene)
  const present = useIsPresent()
  useEffect(() => (present ? startVarSound(verdict ?? 'tjek') : undefined), [verdict, present])
  const { text, decided } = useScript(verdict)
  const result = verdict && decided ? RULINGS[verdict] : null
  const suspect = props.teams.find((t) => t.id === props.live.suspect)
  const middle = Math.ceil(props.teams.length / 2)

  return (
    <div className="absolute inset-0 overflow-hidden font-retro font-black" data-var={verdict ?? 'tjek'}>
      <div className="synth-bg">
        <div className="synth-grid" />
      </div>
      <Spotlights color={result?.color} />

      <motion.div
        className="absolute inset-x-0 top-[24px] flex justify-center"
        initial={{ scale: 5, y: 400, opacity: 0 }}
        animate={{ scale: [5, 3.4, 3.4, 1], y: [400, 400, 400, 0], opacity: 1 }}
        transition={{ duration: 1.7, times: [0, 0.12, 0.72, 1], ease: 'easeInOut', opacity: { duration: 0.1 } }}
        style={{ zIndex: 2 }}
      >
        <div className="rounded-2xl border-[6px] border-neon-yellow bg-[#0b0614] px-9 text-[88px] leading-[1.2] neon-pink shadow-[0_0_40px_#ffe14d]">VAR</div>
      </motion.div>

      <motion.div className="absolute inset-0" initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: SIGN, type: 'spring', stiffness: 170, damping: 17 }}>
        <TeamsAt left teams={props.teams.slice(0, middle)} />
        <TeamsAt teams={props.teams.slice(middle)} />

        <div className="absolute top-[166px] left-[342px] h-[732px] w-[1236px]">
          <Bulbs color={result?.color} deciding={verdict !== null && !decided} />
          <div className="absolute inset-[42px] overflow-hidden rounded-xl bg-black">
            <motion.div
              className="absolute inset-0"
              animate={verdict ? { scale: 1, x: 0, y: 0 } : { scale: [1, 1, 1.4, 1.4, 1.4, 1.4, 1, 1], x: [0, 0, 170, 170, -170, -170, 0, 0], y: [0, 0, 50, 50, -20, -20, 0, 0] }}
              transition={verdict ? { duration: 0.4 } : { delay: SIGN, duration: LOOP, times: [0, 0.1, 0.17, 0.4, 0.5, 0.74, 0.82, 1], repeat: Infinity, ease: 'easeInOut' }}
            >
              <Situation {...props} />
            </motion.div>
            {verdict ? <motion.div className="absolute inset-0 bg-[#0b0614]" initial={{ opacity: 0 }} animate={{ opacity: decided ? 0.55 : 0.78 }} /> : suspect ? null : <Viewfinder />}
            <AnimatePresence>{suspect && <Mugshot key={suspect.id} team={suspect} verdict={decided ? verdict : null} />}</AnimatePresence>
            {verdict && !decided && <Deciding />}
          </div>
        </div>
      </motion.div>

      {result && <Stamp key={verdict} color={result.color} word={result.word} party={verdict === 'medhold'} aside={!!suspect} />}

      <motion.div
        className="absolute inset-x-[120px] bottom-[34px] flex h-[112px] items-center justify-center rounded-full border-4 bg-[#0b0614e6]"
        style={{ borderColor: result?.color ?? CYAN, boxShadow: `0 0 40px ${result?.color ?? CYAN}88` }}
        initial={{ opacity: 0, y: 160 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: SIGN, duration: 0.35 }}
      >
        <AnimatePresence mode="wait">
          <motion.div key={text} className="text-[52px] whitespace-nowrap text-white" initial={{ opacity: 0, y: 26 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -26 }} transition={{ duration: 0.12 }}>
            {text}
          </motion.div>
        </AnimatePresence>
      </motion.div>
    </div>
  )
}

/** Teksten nederst, i takt med stemmen, og om ordet er faldet. */
function useScript(verdict: Verdict | null) {
  const [now, setNow] = useState<{ of: Verdict | null; text: string; decided: boolean } | null>(null)
  useEffect(() => {
    const say = (text: string, at: number, decided = false) => setTimeout(() => setNow({ of: verdict, text, decided }), at * 1000)
    const r = verdict && RULINGS[verdict]
    const timers = r
      ? [say('PROTESTEN ER…', r.protest), say(`PROTESTEN ER ${r.word}!`, r.hit, true), ...r.more.map((m) => say(m.text, m.at, true))]
      : [say('DOMMEREN GENNEMGÅR NU SITUATIONEN', LINE_2_AT)]
    return () => timers.forEach(clearTimeout)
  }, [verdict])
  if (now?.of === verdict) return now
  return { text: verdict ? 'AFGØRELSEN ER TRUFFET' : 'DER ER REGISTRERET BROK I STUEN', decided: false }
}

/** Det, der var på skærmen, da værten trykkede. Det står stille som et frosset billede og har ingen lyd. */
function Situation({ live, teams, events }: Props) {
  const scene = live.resumeScene
  const c = live.content
  // Introer og rejser på pladen har deres egen sang og må ikke starte igen herinde.
  const still = c && c.kind !== 'round-intro' && c.kind !== 'wheel-intro' && !(c.kind === 'map' && c.startedAt !== undefined)
  const secret = scoresHidden(live)
  const picture =
    scene === 'wheel' ? <WheelScene wheel={live.wheel} teams={teams} /> : scene === 'scoreboard' ? secret ? <SecretScores teams={teams} /> : <ScoreboardScene teams={teams} events={events} /> : scene === 'content' && still ? <ContentScene content={c} teams={teams} /> : null
  return (
    <div className="absolute top-0 left-0 origin-top-left [&_*]:![animation-play-state:paused]" style={{ width: STAGE_W, height: STAGE_H, transform: `scale(${1152 / STAGE_W})` }}>
      {picture ?? <TitleCard title={c?.kind === 'round-intro' ? c.title : 'SITUATIONEN'} />}
      {picture && showsScoreBar({ ...live, scene: scene! }, teams) && <ScoreBar teams={teams} events={events} secret={secret} />}
    </div>
  )
}

const TitleCard = ({ title }: { title: string }) => (
  <div className="absolute inset-0">
    <div className="synth-bg">
      <div className="synth-sun" />
      <div className="synth-grid" />
    </div>
    <div className="absolute inset-0 flex items-center justify-center px-[80px] text-center text-[130px] leading-tight neon-cyan">{title}</div>
  </div>
)

const STEP = 0.5 // ét slag i musikken
/** Pærer hele vejen rundt om storskærmen, som løber i ring. */
const BULBS = [
  ...Array.from({ length: 20 }, (_, i) => ({ x: 21 + (i * 1194) / 20, y: 21 })),
  ...Array.from({ length: 12 }, (_, i) => ({ x: 1215, y: 21 + (i * 690) / 12 })),
  ...Array.from({ length: 20 }, (_, i) => ({ x: 1215 - (i * 1194) / 20, y: 711 })),
  ...Array.from({ length: 12 }, (_, i) => ({ x: 21, y: 711 - (i * 690) / 12 })),
]

/** Før afgørelsen skifter pærerne mellem grøn og rød, så ingen kan se, hvor det bærer hen. */
function Bulbs({ color, deciding }: { color?: string; deciding: boolean }) {
  const frame = color ?? PINK
  return (
    <div className="absolute inset-0 rounded-3xl border-4 bg-[#2a0b45]" style={{ borderColor: frame, boxShadow: `0 0 70px ${frame}aa` }}>
      {[0, 1, 2, 3].map((group) => (
        <motion.div
          key={`${group}-${deciding}-${color}`}
          className="absolute -inset-1"
          initial={{ opacity: 0.25 }}
          animate={color ? { opacity: [1, 0.45, 1] } : { opacity: [1, 0.2, 0.2, 0.2, 1] }}
          transition={color ? { duration: 1, repeat: Infinity, delay: (group % 2) * STEP } : { duration: 4 * STEP, times: [0, 0.3, 0.5, 0.75, 1], repeat: Infinity, delay: group * STEP }}
        >
          {BULBS.map(
            (b, i) =>
              i % 4 === group && (
                <span
                  key={i}
                  className="absolute size-[24px] -translate-1/2 rounded-full"
                  style={{ left: b.x, top: b.y, ...bulb(color ?? (deciding ? (group % 2 ? RED : GREEN) : YELLOW)) }}
                />
              ),
          )}
        </motion.div>
      ))}
    </div>
  )
}
const bulb = (c: string) => ({ background: `radial-gradient(circle, #fff 20%, ${c} 60%)`, boxShadow: `0 0 18px ${c}` })

/** Søger, streg og tilbagespoling oven på billedet. Følger zoomet i samme gennemløb. */
function Viewfinder() {
  const loop = { delay: SIGN, duration: LOOP, repeat: Infinity, ease: 'linear' as const }
  return (
    <>
      <motion.div
        className="absolute inset-y-0 left-0 w-[260px]"
        style={{ background: `linear-gradient(90deg, transparent, ${CYAN}55)`, borderRight: `6px solid ${CYAN}` }}
        initial={{ x: -270 }}
        animate={{ x: [-270, 1160, 1160] }}
        transition={{ ...loop, duration: LOOP / 2, times: [0, 0.8, 1] }}
      />
      <motion.svg
        viewBox="0 0 400 300"
        className="absolute top-[174px] left-[376px] h-[300px] w-[400px]"
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 1, 1, 1, 1, 0, 0], scale: [1.8, 1.8, 1, 1.06, 1, 1.06, 1.8, 1.8] }}
        transition={{ ...loop, times: [0, 0.1, 0.18, 0.4, 0.5, 0.74, 0.8, 1] }}
      >
        <path d="M10 80V10H90M310 10H390V80M390 220V290H310M90 290H10V220" fill="none" stroke={YELLOW} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" />
      </motion.svg>
      <motion.div
        className="absolute inset-0 flex items-center justify-center gap-6"
        style={{ background: 'repeating-linear-gradient(0deg, #ffffff40 0 5px, transparent 5px 22px)' }}
        initial={{ opacity: 0 }}
        animate={{ opacity: [0, 0, 1, 1, 0, 0] }}
        transition={{ ...loop, times: [0, 0.76, 0.77, 0.9, 0.91, 1] }}
      >
        <Rewind />
        <Rewind />
      </motion.div>
      <div className="absolute top-4 left-5 flex items-center gap-3 rounded-full bg-black/80 px-5 py-1.5 text-[26px] text-white">
        <motion.span className="size-[18px] rounded-full" style={{ background: RED }} animate={{ opacity: [1, 0.15, 1] }} transition={{ duration: 1, repeat: Infinity }} />
        GENTAGELSE
      </div>
    </>
  )
}

const Rewind = () => (
  <svg viewBox="0 0 100 100" className="size-[170px]" style={{ filter: `drop-shadow(0 0 14px ${PINK})` }}>
    <path d="M90 6V94L10 50Z" fill="#fff" stroke={PINK} strokeWidth={7} strokeLinejoin="round" />
  </svg>
)

/** ✓ og ✗ lyser på skift, lige længe, til stemmen siger ordet. */
function Deciding() {
  return (
    <div className="absolute inset-0 flex items-center justify-center gap-[130px]">
      {[
        { color: GREEN, d: 'M22 53L42 73L78 30', delay: 0 },
        { color: RED, d: 'M27 27L73 73M73 27L27 73', delay: 0.4 },
      ].map((l) => (
        <motion.svg
          key={l.color}
          viewBox="0 0 100 100"
          className="size-[330px] rounded-full border-[12px]"
          style={{ borderColor: l.color, background: `${l.color}44`, boxShadow: `0 0 80px ${l.color}` }}
          initial={{ opacity: 0.2 }}
          animate={{ opacity: [1, 1, 0.2, 0.2], scale: [1.08, 1.08, 0.92, 0.92] }}
          transition={{ duration: 0.8, delay: l.delay, times: [0, 0.45, 0.55, 1], repeat: Infinity }}
        >
          <path d={l.d} fill="none" stroke="#fff" strokeWidth={13} strokeLinecap="round" strokeLinejoin="round" />
        </motion.svg>
      ))}
    </div>
  )
}

const CONFETTI = Array.from({ length: 44 }, (_, i) => {
  const a = (i / 44) * Math.PI * 2
  const far = 520 + ((i * 97) % 420)
  return { x: Math.cos(a) * far, y: Math.sin(a) * far * 0.6, turn: (i * 83) % 720, color: [YELLOW, PINK, CYAN, GREEN][i % 4] }
})

/** Ordet falder hen over storskærmen, på samme slag som i lyden (HIT i scripts/make-var-sounds.py). */
function Stamp({ color, word, party, aside }: { color: string; word: string; party: boolean; /** Glider bagefter op i hjørnet, så forbryderfotoet kan ses. */ aside: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-0 z-10" data-stamp>
      <motion.div className="absolute inset-0" style={{ background: color }} initial={{ opacity: 0.6 }} animate={{ opacity: 0 }} transition={{ duration: 0.6 }} />
      {party && (
        <div className="absolute top-[530px] left-1/2">
          {CONFETTI.map((s, i) => (
            <motion.div key={i} className="absolute h-[16px] w-[34px] rounded-sm" style={{ background: s.color }} initial={{ x: 0, y: 0 }} animate={{ x: s.x, y: [0, s.y - 140, s.y + 420], rotate: s.turn, opacity: [1, 1, 0] }} transition={{ delay: 0.66, duration: 2.6, ease: 'easeOut' }} />
          ))}
        </div>
      )}
      <motion.div className="absolute inset-0" initial={false} animate={aside ? { x: -390, y: -215, scale: 0.42 } : { x: 0, y: 0, scale: 1 }} transition={aside ? { delay: 1.5, duration: 0.45, ease: 'easeInOut' } : { duration: 0 }}>
      <motion.div className="absolute inset-x-0 top-[532px] flex justify-center" style={{ y: '-50%' }} initial={{ scale: 3, rotate: -14, opacity: 0.3 }} animate={{ scale: [3, 1, 1.06, 1], rotate: -5, opacity: 1 }} transition={{ duration: 0.34, times: [0, 0.35, 0.65, 1], ease: 'easeIn' }}>
        <div
          className="rounded-[36px] border-[14px] bg-[#0b0614ee] px-[56px] py-[26px] leading-none whitespace-nowrap text-white"
          style={{ borderColor: color, fontSize: word.length > 6 ? 176 : 220, textShadow: `0 0 10px ${color}, 0 0 34px ${color}, 0 0 80px ${color}`, boxShadow: `0 0 100px ${color}` }}
        >
          {word}
        </div>
      </motion.div>
      </motion.div>
    </div>
  )
}

/** Holdene ser med fra hver sin side. */
function TeamsAt({ teams, left }: { teams: Team[]; left?: boolean }) {
  const size = teams.length <= 1 ? 230 : teams.length === 2 ? 190 : 110
  return (
    <div className={`absolute top-[166px] flex h-[732px] w-[290px] flex-col items-center justify-center ${teams.length > 2 ? 'gap-5' : 'gap-12'} ${left ? 'left-[26px]' : 'right-[26px]'}`}>
      {teams.map((t) => (
        <motion.div key={t.id} className="flex w-full flex-col items-center gap-3" animate={{ y: [0, -12, 0] }} transition={{ duration: 2, delay: left ? 0 : 1, repeat: Infinity, ease: 'easeInOut' }}>
          <div className="rounded-2xl" style={{ boxShadow: `0 0 50px ${t.color}` }}>
            <TeamBadge team={t} size={size} />
          </div>
          {/* Orbitron er ca. 0,85 em bred pr. tegn. */}
          <div className="max-w-full truncate leading-tight" style={{ color: t.color, textShadow: `0 0 18px ${t.color}`, fontSize: Math.max(22, Math.min(size > 110 ? 44 : 28, Math.floor(290 / (t.name.length * 0.85)))) }}>
            {t.name}
          </div>
        </motion.div>
      ))}
    </div>
  )
}

/** Projektører, der svinger hen over studiet. */
const Spotlights = ({ color }: { color?: string }): ReactNode =>
  [
    { left: 120, from: -28, to: 22, c: PINK },
    { left: 620, from: 18, to: -24, c: CYAN },
    { left: 1080, from: -20, to: 24, c: YELLOW },
    { left: 1580, from: 26, to: -24, c: PINK },
  ].map((l) => (
    <motion.div
      key={l.left}
      className="absolute top-[-120px] h-[1500px] w-[220px] origin-top"
      style={{ left: l.left, clipPath: 'polygon(46% 0, 54% 0, 100% 100%, 0 100%)', background: `linear-gradient(${color ?? l.c}aa, transparent 85%)` }}
      animate={{ rotate: [l.from, l.to, l.from] }}
      transition={{ duration: LOOP / 2, repeat: Infinity, ease: 'easeInOut' }}
    />
  ))
