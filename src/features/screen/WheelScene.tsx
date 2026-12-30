import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useRef, useState } from 'react'
import type { Team } from '../../core/types'
import { restTurn, spinTurns, STOP_MS, stopTarget, stopTurns, WHEEL_FIELDS, type WheelField, type WheelState } from '../../core/wheel'
import { Burst } from './Burst'
import { AboveScoreBar } from './ScoreBar'
import { TeamBadge } from './Scenes'
import { clink, fanfare, sadTrombone, wheelTick } from './sound'

const R = 440

/** Lykkehjulet eller Taberhjulet på storskærmen. Hosten styrer SPIN og STOP; resultatet vises først, når hjulet står stille. */
export function WheelScene({ wheel, teams }: { wheel: WheelState; teams: Team[] }) {
  const { spin, fields } = wheel
  const team = teams.find((t) => t.id === wheel.teamId) ?? null
  const { wheelRef, pointerRef, landedId } = useWheelMotion(wheel)
  const landed = spin?.result && landedId === spin.id ? WHEEL_FIELDS[spin.result] : null

  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-grid opacity-30" />
      </div>
      {landed && (
        <motion.div
          className="absolute inset-0"
          style={{ background: `radial-gradient(circle at 74% 50%, ${landed.color}66, transparent 60%)` }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.6] }}
          transition={{ duration: 0.8 }}
        />
      )}

      <AboveScoreBar>
        <div className="absolute top-[60px] left-[70px] size-[960px]">
          <Rim />
          <div ref={wheelRef} className="absolute inset-0 will-change-transform">
            <Disc fields={fields} landed={landed ? spin!.slot : null} />
          </div>
          <div ref={pointerRef} className="absolute top-[-34px] left-1/2 origin-top will-change-transform">
            <Pointer />
          </div>
        </div>

        <div className="absolute inset-y-[60px] right-[70px] flex w-[740px] flex-col items-center justify-center gap-9 text-center">
          <AnimatePresence mode="wait">
            {landed ? (
              <motion.div
                key="resultat"
                className="flex w-full flex-col items-center gap-5"
                initial={{ scale: 0.2, opacity: 0, rotate: -10 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 190, damping: 12 }}
              >
                <div className="text-[230px] leading-none">{landed.icon}</div>
                <div className="font-retro text-[84px] leading-none font-black whitespace-nowrap" style={{ color: landed.color, textShadow: `0 0 40px ${landed.color}` }}>
                  {landed.name}
                </div>
                <div className="font-retro text-[38px] leading-snug font-bold text-white">{landed.text}</div>
                {team && <TeamLine team={team} />}
              </motion.div>
            ) : (
              <motion.div key="spil" className="flex w-full flex-col items-center gap-9" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.1 } }}>
                <h1 className="font-display text-[96px] leading-[1.1] neon-pink">
                  {wheel.mode === 'lucky' ? 'Taber-' : 'Lykke-'}
                  <br />
                  hjulet
                </h1>
                {wheel.mode === 'lucky' && <p className="font-retro text-[36px] font-bold text-white/85">Lidt hjælp til dem, der er bagud</p>}
                {team && (
                  <>
                    <TeamBadge team={team} size={250} />
                    <TeamLine team={team} />
                  </>
                )}
                <motion.div
                  key={spin ? (spin.stoppedAt === null ? 'råb' : 'bremser') : 'klar'}
                  className="font-retro text-[62px] font-black text-neon-yellow"
                  animate={spin && spin.stoppedAt === null ? { scale: [1, 1.15, 1] } : { opacity: [0.5, 1, 0.5] }}
                  transition={{ duration: spin ? 0.7 : 1.8, repeat: Infinity }}
                >
                  {!spin ? 'ER I KLAR?' : spin.stoppedAt === null ? 'RÅB STOP!' : 'UHHH…'}
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
        {landed && (landed.points > 0 || landed.powerup || spin!.result === 'cheers') && <Burst />}
      </AboveScoreBar>
    </div>
  )
}

/** Pilen øverst på hjulet. */
export function Pointer() {
  return (
    <svg width="100" height="110" viewBox="-50 0 100 110" className="-ml-[50px]" style={{ filter: 'drop-shadow(0 0 16px #ffe14d)' }}>
      <path d="M-42 6 H42 L0 104 Z" fill="#ffe14d" stroke="#0b0614" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  )
}

function TeamLine({ team }: { team: Team }) {
  return (
    <div
      className="max-w-full truncate font-retro leading-tight font-black"
      // Orbitron er ca. 0,85 em bred pr. tegn.
      style={{ color: team.color, textShadow: `0 0 24px ${team.color}`, fontSize: Math.max(30, Math.min(60, Math.floor(740 / (team.name.length * 0.85)))) }}
    >
      {team.name}
    </div>
  )
}

/**
 * Drejer hjulet direkte i DOM'en på hvert billede. Tiden tælles fra, skærmen selv ser SPIN og STOP,
 * så det kører jævnt, også når kontrolpanelet er på en telefon med et andet ur.
 */
function useWheelMotion({ spin, fields }: WheelState) {
  const wheelRef = useRef<HTMLDivElement>(null)
  const pointerRef = useRef<HTMLDivElement>(null)
  const turn = useRef(0.5 / Math.max(1, fields.length)) // begynd midt i et felt
  const [landedId, setLandedId] = useState<string | null>(null)

  const id = spin?.id ?? null
  const stoppedAt = spin?.stoppedAt ?? null
  const key = `${id}:${stoppedAt}`
  const [openedAt] = useState(key) // spinnet, der var i gang, da skærmen blev åbnet
  const latest = useRef({ spin, fields })
  useEffect(() => {
    latest.current = { spin, fields }
  })

  useEffect(() => {
    const { spin, fields } = latest.current
    // Åbnes skærmen midt i et spin, springes der ind på det rette sted ud fra hostens ur.
    const late = key === openedAt && spin ? Math.max(0, Date.now() - (stoppedAt ?? spin.startedAt)) : 0
    const begin = performance.now() - late
    const from = turn.current
    const target = spin?.result ? stopTarget(from, restTurn(fields.length, spin.slot, spin.frac)) : null
    let raf = 0
    const slots = Math.max(6, fields.length) // stifterne, pilen klikker mod
    let slot = Math.floor(turn.current * slots)
    let kick = 0

    const frame = (now: number) => {
      const ms = Math.max(0, now - begin)
      turn.current = !spin ? from : target === null ? from + spinTurns(ms) : stopTurns(from, target, ms)
      if (wheelRef.current) wheelRef.current.style.transform = `rotate(${(turn.current % 1) * 360}deg)`

      const nextSlot = Math.floor(turn.current * slots)
      if (nextSlot !== slot) {
        slot = nextSlot
        kick = 1
        if (spin) wheelTick()
      }
      kick *= 0.86
      if (pointerRef.current) pointerRef.current.style.transform = `rotate(${-18 * kick}deg)`

      if (target !== null && ms >= STOP_MS) {
        if (pointerRef.current) pointerRef.current.style.transform = ''
        setLandedId(id)
        if (late < STOP_MS) playResult(spin!.result!)
        return
      }
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [id, stoppedAt, key, openedAt])

  return { wheelRef, pointerRef, landedId }
}

function playResult(result: WheelField) {
  if (result === 'cheers') clink()
  else if (result === 'nitten' || result === 'minus') sadTrombone()
  else fanfare()
}

/** Kant med pærer, der blinker på skift. Uden `glow`, når hjulet flyttes og skaleres, for filteret er tungt. */
export function Rim({ glow = true }: { glow?: boolean }) {
  // Hver anden pære ligger i sit eget lag og toner i css, så kanten kun tegnes én gang.
  return (
    <>
      {glow && <div className="absolute inset-[17px] rounded-full" style={{ boxShadow: '0 0 40px #ff2bd6aa' }} />}
      <svg viewBox="-480 -480 960 960" className="absolute inset-0">
        <circle r={R + 20} fill="#160a26" stroke="#ff2bd6" strokeWidth="6" />
      </svg>
      {['#00f0ff', '#ffe14d'].map((color, odd) => (
        <svg key={color} viewBox="-480 -480 960 960" className="rim-bulbs absolute inset-0" style={{ animationDelay: `${odd * -0.5}s` }}>
          {Array.from({ length: 12 }, (_, i) => {
            const a = ((i * 2 + odd) / 24) * Math.PI * 2
            return <circle key={i} cx={Math.cos(a) * (R + 12)} cy={Math.sin(a) * (R + 12)} r="8" fill={color} />
          })}
        </svg>
      ))}
    </>
  )
}

/** Hjulskiven. Felterne deler cirklen ligeligt, uanset hvor mange der er slået til. */
export function Disc({ fields, landed }: { fields: WheelField[]; landed: number | null }) {
  const n = fields.length
  // Mange felter er smalle, så ikon og tekst rykker ud mod kanten.
  const look = n > 8 ? { icon: 80, iconY: 104, text: 25, textY: 142, line: 30 } : n > 6 ? { icon: 96, iconY: 135, text: 31, textY: 190, line: 38 } : { icon: 110, iconY: 135, text: 38, textY: 190, line: 44 }
  const at = (turn: number, r: number) => `${Math.sin(turn * 2 * Math.PI) * r} ${-Math.cos(turn * 2 * Math.PI) * r}`
  return (
    <svg viewBox="-480 -480 960 960" className="absolute inset-0">
      {fields.map((f, i) => {
        const field = WHEEL_FIELDS[f]
        const dim = landed !== null && landed !== i
        return (
          <g key={i} opacity={dim ? 0.3 : 1} style={{ transition: 'opacity 0.4s' }}>
            {n === 1 ? (
              <circle r={R} fill={field.color} />
            ) : (
              <path d={`M0 0 L${at(i / n, R)} A${R} ${R} 0 0 1 ${at((i + 1) / n, R)} Z`} fill={field.color} stroke="#0b0614" strokeWidth="8" />
            )}
            <g transform={`rotate(${((i + 0.5) / n) * 360})`} textAnchor="middle" fill="#0b0614">
              <text y={-R + look.iconY} fontSize={look.icon}>
                {field.icon}
              </text>
              {field.name.split(' ').map((word, k) => (
                <text key={word} y={-R + look.textY + k * look.line} fontSize={look.text} className="font-retro font-black">
                  {word}
                </text>
              ))}
            </g>
          </g>
        )
      })}
      <circle r="78" fill="#0b0614" stroke="#ffe14d" strokeWidth="8" />
      <text textAnchor="middle" y="22" fontSize="62">
        ⭐
      </text>
    </svg>
  )
}
