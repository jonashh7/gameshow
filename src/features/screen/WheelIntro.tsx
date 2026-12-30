import { AnimatePresence, motion, useAnimate } from 'motion/react'
import { memo, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { LiveMap } from '../../core/content'
import { PRIZE_LEAD_SECONDS, WHEEL_INTRO_SECONDS, WHEEL_LEAD_SECONDS } from '../../core/music'
import { withBuzzer } from '../../core/map'
import type { Team } from '../../core/types'
import { WHEEL_FIELDS, WHEEL_NAME, wheelFields, type WheelMode } from '../../core/wheel'
import { Burst } from './Burst'
import { boardLayout, MapScene, Road, Stop, tokenSize } from './MapScene'
import { Particles } from './Particles'
import { paintCoins } from './particlePaint'
import { BAR_H } from './ScoreBar'
import { TeamBadge } from './Scenes'
import { STAGE_H } from './Stage'
import { tick } from './sound'
import { useSongTime } from './useSongTime'
import { Disc, Pointer, Rim } from './WheelScene'
import { introTurn } from './wheelIntroTurn'

export const WHEEL_SRC = `${import.meta.env.BASE_URL}audio/lykkehjul.mp3`

/** Sekstendedelene i sangen (ca. 110 slag i minuttet). */
const PULSE = 0.137

/** Tider i sekunder i sangen, aflæst af lydbilledet. Ret dem her, hvis billede og lyd ikke følges. */
const CUE = {
  stabs: 0.23, // syv dybe stød på sekstendedele
  hush: 1.2,
  boom: 1.89,
  hint: 3,
  kicks: [4.42, 4.56, 4.69], // trommerne sætter i gang
  line1: [5.3, 5.95, 6.85, 7.65], // "Et hjul" · "af lykke" · "alt kan" · "ske"
  prizes: [8.8, 9.88, 10.75, 12.7], // "En skål" · "et point" · "eller måske" · "en fordel"
  pop: 13.5,
  letters: 14.6, // ét bogstav pr. sekstendedel
  finale: 16.6,
  settle: 17.35, // hjulet glider på plads til spillet
  end: WHEEL_INTRO_SECONDS - WHEEL_LEAD_SECONDS,
}
/** Her ryster billedet. Kun på det første trommeslag: tre rystelser oven i hinanden ligner, at billedet hakker. */
const HITS = [CUE.boom, CUE.kicks[0], CUE.line1[3], CUE.pop, CUE.finale]
const LINE1 = ['ET HJUL', 'AF LYKKE', 'ALT KAN', 'SKE!']
const PRIZES = [
  { icon: '🥂', text: 'EN SKÅL', color: '#ff2bd6' },
  { icon: '⭐', text: 'ET POINT', color: '#39ff88' },
  { icon: '🔄', text: 'EN FORDEL', color: '#00f0ff' },
]
const GOLD = '#ffe14d'
/** Kan ikke ses, men er nok til, at browseren tegner laget færdigt. Ved 0 venter den. */
const UNSEEN = 0.004

/** Hjulet i samme størrelse og på samme sted som i WheelScene, så skiftet til spillet ikke kan ses. */
const WHEEL = 960
const SHRINK = (STAGE_H - BAR_H) / STAGE_H
const HOME = { x: 960 + (70 + WHEEL / 2 - 960) * SHRINK, y: (60 + WHEEL / 2) * SHRINK, scale: SHRINK }

type Props = { map: LiveMap; startedAt: number; teams: Team[] }

/** Overraskelsen på vej til Lykkehjulet. Genindlæses skærmen efter sangen, vises bare pladen med hjulet. */
export function WheelIntro(props: Props) {
  const [late] = useState(() => Date.now() - props.startedAt > WHEEL_INTRO_SECONDS * 1000)
  return late ? <MapScene map={props.map} teams={props.teams} /> : <Surprise {...props} />
}

/** Sangen begynder `lead` sekunder efter starten. */
function useIntroSong(startedAt: number, lead: number) {
  // En lille forsinkelse på vejen til skærmen må ikke klippe begyndelsen af sangen.
  const [begin] = useState(() => (Date.now() - startedAt < 1500 ? Date.now() : startedAt) + lead * 1000)
  return { ...useSongTime(WHEEL_SRC, begin, CUE.end, true), begin }
}

/**
 * Det ligner en helt almindelig rejse til næste runde, men sangen slukker lyset, og hjulet bryder op af vejen.
 * Til sidst står det præcis, hvor hjulspillet tager over.
 */
function Surprise({ map, startedAt, teams }: Props) {
  const song = useIntroSong(startedAt, WHEEL_LEAD_SECONDS)
  const { t } = song
  const { at = 0 } = map
  const stops = withBuzzer(map.stops)
  const { pos, spot } = boardLayout(stops.length)
  const origin = spot(at) ?? pos[0]
  const dark = t >= CUE.boom
  const out = t >= CUE.kicks[0]

  return (
    <WheelShow {...song} origin={origin} mode="chance">
      <Board map={map} teams={teams} t={t} />

      {/* Tekst i mørket */}
      <AnimatePresence>
        {dark && !out && (
          <motion.div key="mørke" className="absolute inset-x-0 top-[200px] text-center font-retro font-black text-white will-change-transform" exit={{ opacity: 0, scale: 1.6, transition: { duration: 0.12 } }}>
            <motion.div className="text-[170px] leading-none" style={{ textShadow: '0 0 40px #ef4444' }} initial={{ scale: 3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}>
              VENT!
            </motion.div>
            {t >= CUE.hint && (
              <motion.div className="mt-8 text-[64px] leading-tight text-neon-yellow" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 0.5, 1] }} transition={{ duration: 0.8 }}>
                Der er noget på vejen…
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </WheelShow>
  )
}

/**
 * Introen til hjulet for den bedste buzzerlyd: samme sang og billeder, men uden overraskelsen på pladen.
 * I sangens åbning afsløres vinderen: overskriften på stødene, holdet på braget, og hjulet kommer på trommerne.
 */
export function PrizeWheelIntro({ startedAt, team }: { startedAt: number; team: Team | null }) {
  const song = useIntroSong(startedAt, PRIZE_LEAD_SECONDS)
  const { t } = song
  const shown = t >= CUE.boom
  const pop = (on: boolean, from: number) => ({ initial: false, animate: { opacity: on ? 1 : 0, scale: on ? 1 : from }, transition: { type: 'spring', stiffness: 260, damping: 16 } }) as const
  const winner = (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-10 text-center font-retro font-black">
      <div className="flex gap-10 text-[100px] leading-none neon-cyan" style={{ opacity: t >= CUE.hush && !shown ? 0.3 : 1, transition: 'opacity 0.3s' }}>
        <motion.span {...pop(t >= CUE.stabs, 1.8)}>BEDSTE</motion.span>
        <motion.span {...pop(t >= CUE.stabs + 3 * PULSE, 1.8)}>BUZZERLYD</motion.span>
      </div>
      {team && (
        <motion.div className="flex flex-col items-center gap-10" {...pop(shown, 2.4)}>
          <TeamBadge team={team} size={380} />
          <div className="max-w-[1700px] truncate text-[110px] leading-tight" style={{ color: team.color, textShadow: `0 0 40px ${team.color}` }}>
            {team.name}
          </div>
        </motion.div>
      )}
      <motion.div className="text-[64px] leading-none text-neon-yellow" {...pop(t >= CUE.hint, 0.4)}>
        I HAR VUNDET ET SPIN!
      </motion.div>
    </div>
  )
  return (
    <WheelShow {...song} origin={{ x: 960, y: 900 }} mode="buzzer">
      <AnimatePresence>
        {t < CUE.kicks[0] && (
          <motion.div key="vinder" className="absolute inset-0" exit={{ opacity: 0, y: -900, transition: { duration: 0.35, ease: 'easeIn' } }}>
            {winner}
          </motion.div>
        )}
      </AnimatePresence>
    </WheelShow>
  )
}

type ShowProps = { t: number; begin: number; blocked: boolean; origin: { x: number; y: number }; mode: WheelMode; children: ReactNode }

/** Fra trommerne og frem: hjulet hamres op fra `origin`, teksten følger sangen, og hjulet ender på sin plads. `children` er det, der ses før. */
function WheelShow({ t, begin, blocked, origin, mode, children }: ShowProps) {
  // Hjulet og strålerne er tunge at tegne første gang. De lægges usynligt klar i den stille optakt, så billedet ikke hakker, når de popper frem.
  const ready = t >= CUE.boom + 0.4
  const out = t >= CUE.kicks[0]
  const zoom = t >= CUE.line1[0]
  const prizes = t >= CUE.prizes[0] - 0.25 && t < CUE.letters - 0.35
  const finale = t >= CUE.finale
  const settle = t >= CUE.settle

  const [scope, animate] = useAnimate()
  const hits = HITS.filter((h) => t >= h).length
  useEffect(() => {
    if (hits) void animate(scope.current, { x: [0, -26, 20, -10, 0], y: [0, 14, -12, 5, 0] }, { duration: 0.4 })
  }, [hits, animate, scope])
  const kicks = CUE.kicks.filter((k) => t >= k).length

  return (
    <motion.div className="absolute inset-0 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }}>
      <div ref={scope} className="absolute inset-0 will-change-transform">
        {children}

        {/* Gyldne stråler bag hjulet */}
        {ready && t < CUE.settle + 0.7 && (
          <motion.div
            className="pointer-events-none absolute top-[-660px] left-[-240px] size-[2400px] will-change-transform"
            initial={{ opacity: UNSEEN, rotate: 0 }}
            animate={zoom ? { opacity: settle ? 0 : prizes ? 0.45 : 1, rotate: 200 } : undefined}
            transition={{ opacity: { duration: 0.6 }, rotate: { duration: 14, ease: 'linear' } }}
          >
            <Rays />
          </motion.div>
        )}

        {ready && <BigWheel begin={begin} x={origin.x} y={origin.y} out={out} kicks={kicks} zoom={zoom} prizes={prizes} settle={settle} mode={mode} />}

        {/* "Et hjul af lykke, alt kan ske" */}
        <AnimatePresence>
          {zoom && !prizes && t < CUE.prizes[0] && (
            <motion.div key="linje1" className="absolute inset-x-0 bottom-[50px] flex flex-col items-center text-center font-retro leading-[1.1] font-black" exit={{ opacity: 0, y: 160, transition: { duration: 0.2 } }}>
              {[LINE1.slice(0, 2), LINE1.slice(2)].map((words, row) => (
                <div key={row} className="flex h-[135px] items-center gap-10">
                  {words.map((w, i) => {
                    if (t < CUE.line1[row * 2 + i]) return null
                    const big = w === 'SKE!'
                    return (
                      <motion.span
                        key={w}
                        className={`will-change-transform ${big ? 'text-[150px]' : 'text-[110px]'}`}
                        style={{ color: big ? GOLD : '#fff', textShadow: `0 0 26px ${big ? '#ff8a3d' : '#ff2bd6'}, 0 8px 0 #0b0614, 0 0 14px #000, 0 0 30px #000` }}
                        initial={{ scale: 2.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ type: 'spring', stiffness: 320, damping: 18 }}
                      >
                        {w}
                      </motion.span>
                    )
                  })}
                </div>
              ))}
            </motion.div>
          )}
        </AnimatePresence>

        {/* "En skål, et point eller måske en fordel": tre gevinstkort. Det sidste ryster, før det vendes. */}
        <AnimatePresence>
          {prizes && (
            <motion.div key="gevinster" className="absolute inset-x-0 top-[70px] flex justify-center gap-[70px]" exit={{ opacity: 0, y: -500, transition: { duration: 0.3 } }}>
              {PRIZES.map((p, i) => {
                const open = t >= (i < 2 ? CUE.prizes[i] : CUE.prizes[3])
                const teased = i === 2 && t >= CUE.prizes[2]
                return (
                  <motion.div
                    key={p.text}
                    className="will-change-transform"
                    initial={{ y: -560, rotate: (i - 1) * 14 }}
                    animate={{ y: 0, rotate: open ? 0 : teased ? [-4, 4, -4] : (i - 1) * 3, scale: open ? [1.25, 1] : teased ? 1.08 : 0.94 }}
                    transition={{ type: 'spring', stiffness: 170, damping: 15, delay: open || teased ? 0 : i * 0.06, rotate: teased && !open ? { type: 'tween', duration: PULSE * 2, repeat: Infinity } : undefined, scale: { type: 'tween', duration: 0.25 } }}
                  >
                    <div
                      className="flex h-[400px] w-[460px] flex-col items-center justify-center gap-7 rounded-[44px] border-[10px]"
                      style={{ borderColor: open ? p.color : '#6b21a8', background: open ? `linear-gradient(160deg, ${p.color}77, #0b0614 75%)` : '#1b0b33', boxShadow: open ? `0 0 90px ${p.color}` : '0 20px 50px #000a' }}
                    >
                      <span className={open ? 'text-[180px] leading-none' : 'font-retro text-[220px] leading-none font-black text-neon-purple'}>{open ? (i === 2 && mode === 'buzzer' ? WHEEL_FIELDS.free.icon : p.icon) : '?'}</span>
                      {open && <span className="font-retro text-[52px] leading-none font-black whitespace-nowrap text-white">{p.text}</span>}
                    </div>
                  </motion.div>
                )
              })}
            </motion.div>
          )}
        </AnimatePresence>

        {/* LYKKEHJULET tændes ét bogstav ad gangen */}
        <AnimatePresence>
          {t >= CUE.letters - 0.3 && !settle && (
            <motion.div key="navn" className="absolute inset-x-0 bottom-[60px] flex flex-col items-center gap-7" exit={{ opacity: 0, y: 260, transition: { duration: 0.35 } }}>
              <motion.div className="flex gap-3" animate={{ scale: finale ? [1.35, 1.06] : 1 }} transition={{ duration: 0.4 }}>
                {[...`${WHEEL_NAME[mode]}et`.toUpperCase()].map((c, i) => {
                  const lit = t >= CUE.letters + i * PULSE
                  const color = i % 2 ? '#ff2bd6' : '#00f0ff'
                  return (
                    <motion.div
                      key={i}
                      className="will-change-transform flex h-[176px] w-[140px] items-center justify-center rounded-3xl border-[7px] font-retro text-[112px] leading-none font-black"
                      style={{
                        borderColor: finale ? GOLD : lit ? color : '#3b1667',
                        background: finale ? GOLD : lit ? color : '#12061f',
                        color: finale || lit ? '#0b0614' : '#3b1667',
                        boxShadow: finale ? `0 0 70px ${GOLD}` : lit ? `0 0 46px ${color}` : '0 12px 30px #000a',
                      }}
                      initial={{ y: 320 }}
                      animate={{ y: 0, scale: lit ? [1.4, 1] : 1 }}
                      transition={{ duration: 0.25, y: { type: 'spring', stiffness: 240, damping: 20, delay: i * 0.015 } }}
                    >
                      {c}
                    </motion.div>
                  )
                })}
              </motion.div>
              {finale && (
                <motion.div
                  className="rounded-full border-4 border-neon-yellow bg-black/90 px-14 py-4 font-retro text-[58px] leading-none font-black text-white"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 15 }}
                >
                  NU KAN I VINDE!
                </motion.div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {t >= CUE.kicks[0] && t < CUE.kicks[0] + 3 && <Coins key="op" from={origin} />}
        {t >= CUE.line1[3] && t < CUE.line1[3] + 3 && <Coins key="ske" from={{ x: 960, y: 480 }} />}
        {finale && <Burst />}
      </div>
      {/* Uden for rystelsen, så kanten af glimtet ikke ses */}
      {HITS.slice(1).map((h) => t >= h && t < h + 1 && <Flash key={h} strong={h === CUE.finale} />)}
      {blocked && <div className="absolute top-6 right-6 rounded-xl bg-red-700/90 px-6 py-3 font-retro text-[28px] text-white">Lyd blokeret: klik på skærmen</div>}
    </motion.div>
  )
}

/** Vejen og felterne. De tegnes kun om, når noget på dem skifter, og ikke hver gang sangen rykker. */
const Stops = memo(function Stops({ stops: all, at, next, still }: { stops: LiveMap['stops']; at: number; next: number; still: boolean }) {
  const stops = withBuzzer(all)
  const { pos, road } = boardLayout(stops.length)
  return (
    <>
      <Road d={road} still={still} />
      {stops
        .map((stop, i) => ({ stop, i, p: pos[i] }))
        .sort((a, b) => a.p.y - b.p.y)
        .map(({ stop, i, p }) => (
          <Stop key={i} stop={stop} number={i + 1} p={p} active={i === next} still={still} picked={false} done={i < at} dimmed={false} />
        ))}
    </>
  )
})

/** Pladen. Kameraet kører langsomt ind mod stedet, hvor hjulet gemmer sig. Pladen toner hurtigt væk, når hjulet fylder skærmen, for de to ting på én gang er for tungt for en bærbar. */
function Board({ map, teams, t }: { map: LiveMap; teams: Team[]; t: number }) {
  const { at = 0, from = 0 } = map
  const stops = withBuzzer(map.stops)
  const { pos, spot } = boardLayout(stops.length)
  const origin = spot(at) ?? pos[0]
  const start = spot(from) ?? { x: pos[0].x - 200, y: pos[0].y, s: 1 }
  const next = Math.min(stops.length - 1, Math.ceil(at)) // runden, alle tror, de er på vej til

  const moving = t >= 0.5 - WHEEL_LEAD_SECONDS
  const setOff = moving && t < 0
  const dark = t >= CUE.boom
  const out = t >= CUE.kicks[0]
  const zoom = t >= CUE.line1[0]
  const pulse = Math.floor((t - CUE.stabs) / PULSE)
  const stab = t >= CUE.stabs && t < CUE.hush && pulse % 2 === 0
  useEffect(() => {
    if (setOff) tick()
  }, [setOff])

  const sorted = [...teams].sort((a, b) => a.sort - b.sort)
  const token = tokenSize(teams.length)
  const glide = out ? ({ duration: 0.75, ease: 'easeOut' } as const) : ({ duration: moving ? CUE.hush + WHEEL_LEAD_SECONDS - 0.5 : 0.5, ease: 'easeInOut' } as const)
  if (t >= CUE.line1[0] + 0.35) return null
  return (
    <motion.div
      className="absolute inset-0 will-change-transform"
      style={{ transformOrigin: `${origin.x}px ${origin.y}px` }}
      animate={{ scale: dark ? 1.35 : 1, opacity: zoom ? 0 : 1 }}
      transition={{ duration: 2.5, ease: 'easeInOut', opacity: { duration: 0.3 } }}
    >
      {!dark && (
        <div className="absolute inset-x-0 top-[50px] text-center" style={{ opacity: stab || t >= CUE.hush ? 0.25 : 1 }}>
          <div className="font-retro text-[40px] font-bold tracking-[0.4em] neon-cyan">NÆSTE RUNDE</div>
          <div className="mt-3 font-display text-[110px] leading-none whitespace-nowrap neon-pink">{stops[next].title}</div>
        </div>
      )}
      <Stops stops={map.stops} at={at} next={t < CUE.stabs ? next : -1} still={dark} />

      {/* Lyset: blinker i takt med stødene, dæmpes og går helt ud. Kun stedet på vejen lyser. */}
      <div
        className="absolute inset-[-600px] will-change-[opacity]"
        style={{
          opacity: dark ? 1 : t >= CUE.hush ? 0.75 : stab ? 0.6 : 0,
          transition: t >= CUE.hush && !dark ? 'opacity 0.5s' : undefined,
          background: dark ? `radial-gradient(ellipse 330px 260px at ${origin.x + 600}px ${origin.y + 540}px, transparent 30%, #04010af2 100%)` : '#04010a',
        }}
      />

      {/* Noget lyser op gennem vejen */}
      {t >= CUE.boom + 0.6 && (
        <motion.div
          className="absolute will-change-transform"
          style={{ left: origin.x - 300, top: origin.y - 700 }}
          initial={{ opacity: 0, scaleX: 0.05 }}
          animate={{ opacity: [0.2, 0.9], scaleX: out ? 1.6 : 0.8 }}
          transition={{ duration: out ? 0.2 : 1.9 }}
        >
          <svg width={600} height={720} className="block">
            <linearGradient id="hjul-lys" x1="0" y1="1" x2="0" y2="0">
              <stop stopColor={GOLD} stopOpacity={0.87} />
              <stop offset={1} stopColor={GOLD} stopOpacity={0} />
            </linearGradient>
            <path d="M228 720 H372 L600 0 H0 Z" fill="url(#hjul-lys)" />
          </svg>
        </motion.div>
      )}

      {/* Holdene er på vej, stopper brat og bliver væltet til side, da hjulet kommer op */}
      {sorted.map((team, i) => {
        const side = i - (sorted.length - 1) / 2
        return (
          // Flyttes med transform i egne lag, så pladen nedenunder ikke skal tegnes om imens.
          <motion.div
            key={team.id}
            className="absolute top-0 left-0 z-20 will-change-transform"
            initial={{ x: start.x - token / 2 + side * (token + 8), y: start.y - token * 0.15 }}
            animate={
              out
                ? { x: origin.x - token / 2 + (side < 0 ? -1 : 1) * (330 + Math.abs(side) * token), y: origin.y - 30 }
                : moving
                  ? { x: origin.x - token / 2 + side * (token + 8), y: origin.y - token * 0.15 }
                  : undefined
            }
            transition={glide}
          >
            <motion.div
              className="rounded-2xl will-change-transform"
              style={{ boxShadow: `0 0 26px ${team.color}` }}
              animate={out ? { rotate: side < 0 ? -380 : 380, y: [0, -260, 0] } : { y: !moving ? [0, -14, 0] : dark ? 0 : [0, -40, 0, -40, 0, -40, 0] }}
              transition={glide}
            >
              <TeamBadge team={team} size={token} />
            </motion.div>
          </motion.div>
        )
      })}
    </motion.div>
  )
}

type WheelProps = { begin: number; x: number; y: number; out: boolean; kicks: number; zoom: boolean; prizes: boolean; settle: boolean; mode: WheelMode }

/** Det rigtige hjul med de rigtige felter. Det hamres op af vejen, fylder skærmen og ender på sin plads i spillet. */
const BigWheel = memo(function BigWheel({ begin, x, y, out, kicks, zoom, prizes, settle, mode }: WheelProps) {
  const fields = useMemo(() => wheelFields(mode, [], true), [mode]) // på spillepladen er power-ups altid med, se openWheel
  const disc = useRef<HTMLDivElement>(null)
  /** Slaget, hjulet kom frem på. Derfra vokser det op fra ingenting. */
  const [first, setFirst] = useState<number | null>(null)
  if (out && first === null) setFirst(kicks)
  const n = fields.length
  useEffect(() => {
    let raf = 0
    const frame = () => {
      // WheelScene begynder også midt i det første felt.
      if (disc.current) disc.current.style.transform = `rotate(${(introTurn((Date.now() - begin) / 1000, 0.5 / n) % 1) * 360}deg)`
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [begin, n])

  const place = settle
    ? HOME
    : prizes
      ? { x: 960, y: 1290, scale: 1.55 } // kun den øverste bue ses under gevinsterne
      : zoom
        ? { x: 960, y: 430, scale: 0.8 }
        : out
          ? kicks === first
            ? { x, y: [y + 40, y - 60 - kicks * 50], scale: [0, 0.12 + kicks * 0.1] }
            : { x, y: y - 60 - kicks * 50, scale: 0.12 + kicks * 0.1 }
          : { x, y, scale: 0.8 } // usynligt, i den størrelse det skal tegnes i
  return (
    <motion.div
      className="absolute top-0 left-0 size-[960px] will-change-transform"
      style={{ marginLeft: -WHEEL / 2, marginTop: -WHEEL / 2, opacity: out ? 1 : UNSEEN }}
      initial={{ x, y, scale: 0.8 }}
      animate={place}
      transition={settle ? { duration: 0.75, ease: 'easeInOut' } : { type: 'spring', stiffness: zoom ? 90 : 240, damping: zoom ? 14 : 20 }}
    >
      <Rim glow={false} />
      <div ref={disc} className="absolute inset-0 will-change-transform">
        <Disc fields={fields} landed={null} />
      </div>
      <div className="absolute top-[-34px] left-1/2 origin-top">
        <Pointer />
      </div>
    </motion.div>
  )
})

/** Gyldne stråler, tegnet én gang på et lille lærred. En maske i css skulle regnes om i hvert billede, mens de drejer. */
function Rays() {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const g = canvas.current!.getContext('2d')!
    g.setTransform(0.5, 0, 0, 0.5, 600, 600)
    g.clearRect(-1200, -1200, 2400, 2400)
    g.fillStyle = `${GOLD}55`
    for (let i = 0; i < 15; i++) {
      const a = ((i * 24 - 90) * Math.PI) / 180
      g.beginPath()
      g.moveTo(0, 0)
      g.arc(0, 0, 1190, a, a + (9 * Math.PI) / 180)
      g.fill()
    }
    const fade = g.createRadialGradient(0, 0, 170, 0, 0, 1052)
    fade.addColorStop(0, '#000')
    fade.addColorStop(1, '#0000')
    g.globalCompositeOperation = 'destination-in'
    g.fillStyle = fade
    g.fillRect(-1200, -1200, 2400, 2400)
    g.globalCompositeOperation = 'source-over'
  }, [])
  return <canvas ref={canvas} width={1200} height={1200} className="h-full w-full" />
}

function Flash({ strong }: { strong: boolean }) {
  return (
    <motion.div
      className="pointer-events-none absolute inset-0"
      style={{ background: strong ? '#fff' : GOLD }}
      initial={{ opacity: strong ? 0.9 : 0.45 }}
      animate={{ opacity: 0 }}
      transition={{ duration: strong ? 0.6 : 0.35 }}
    />
  )
}

/** Guldmønter, der sprøjter op og falder ned igen. */
function Coins({ from }: { from: { x: number; y: number } }) {
  return <Particles seconds={2.7} paint={(g, t) => paintCoins(g, t, from)} className="inset-0 h-[1080px] w-[1920px]" />
}
