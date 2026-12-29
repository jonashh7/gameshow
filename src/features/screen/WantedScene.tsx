import { motion } from 'motion/react'
import { useEffect } from 'react'
import { postersFor, type Poster } from '../../core/teamJokes'
import type { Team } from '../../core/types'
import { TeamBadge } from './Scenes'
import { playFx } from './sound'

/** Den første plakat hamres op så mange sekunder inde, og de næste følger efter. */
const FIRST = 1.5
const gap = (n: number) => Math.min(0.9, 3 / n)

/** Holdene hænger som efterlyst-plakater på en trævæg. Knytter an til cowboyduellen i rundens intro. */
export function WantedScene({ startedAt, teams }: { startedAt: number; teams: Team[] }) {
  const posters = postersFor(teams)
  const n = posters.length
  useEffect(() => {
    if (Date.now() - startedAt > 1000) return // genindlæst eller vist igen: ingen lyd
    const stop = playFx('efterlyst')
    const nails = Array.from({ length: n }, (_, i) => setTimeout(() => playFx('soem'), (FIRST + i * gap(n)) * 1000))
    return () => {
      stop()
      nails.forEach(clearTimeout)
    }
  }, [startedAt, n])

  const perRow = n > 4 ? Math.ceil(n / 2) : n
  const scale = n > 4 ? 0.52 : Math.min(1, 1840 / (n * 640))
  return (
    <motion.div className="absolute inset-0 overflow-hidden" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.4 }} data-wanted>
      <Wall />
      <div className="absolute inset-0 grid place-content-center" style={{ gridTemplateColumns: `repeat(${perRow}, ${(n < 3 ? 760 : 640) * scale}px)`, gridAutoRows: 1010 * scale }}>
        {posters.map((p, i) => (
          <div key={p.team.id} className="relative">
            <div className="absolute top-1/2 left-1/2" style={{ transform: `scale(${scale})` }}>
              <Sheet poster={p} index={i} delay={FIRST + i * gap(n)} />
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  )
}

function Sheet({ poster: { team, crime, reward }, index, delay }: { poster: Poster; index: number; delay: number }) {
  const tilt = [-3, 2.5, -1.5, 3.5][index % 4]
  // Rye er ca. 0,72 em bred pr. tegn.
  const nameSize = Math.max(30, Math.min(78, Math.floor(520 / (team.name.length * 0.72))))
  return (
    <motion.div
      className="absolute top-[-475px] left-[-290px] h-[950px] w-[580px] origin-top font-western text-[#3b1d0a]"
      initial={{ scale: 2.4, opacity: 0, rotate: tilt * 5 }}
      animate={{ scale: 1, opacity: 1, rotate: [tilt * 5, tilt, tilt + 2.5, tilt - 1.5, tilt] }}
      transition={{ delay: delay - 0.18, duration: 0.18, ease: 'easeIn', rotate: { delay: delay - 0.18, duration: 1.3, times: [0, 0.14, 0.4, 0.7, 1] } }}
    >
      <div
        className="flex h-full flex-col items-center px-[30px] pt-[52px] text-center"
        style={{
          background: 'radial-gradient(ellipse at 50% 45%, #f7e3b0 0%, #ecca86 65%, #c08a45 100%)',
          clipPath: 'polygon(1% 2%, 22% 0, 48% 1.4%, 77% 0, 99% 1.6%, 100% 30%, 98.6% 55%, 100% 82%, 97% 99%, 70% 98.4%, 45% 100%, 18% 98.6%, 2% 100%, 0 70%, 1.6% 42%, 0 20%)',
        }}
      >
        <div className="text-[86px] leading-none">EFTERLYST</div>
        <div className="mt-3 mb-5 w-full border-y-4 border-[#3b1d0a] py-1 text-[29px] leading-tight">Hele banden, med eller uden svar</div>
        {/* Billedet får lidt gammel tone, men ansigterne skal stadig kunne kendes. */}
        <div className="border-[8px] border-[#3b1d0a]" style={{ filter: 'sepia(0.75) contrast(1.05)' }}>
          <TeamBadge team={{ ...team, color: '#e0b36a' }} size={400} />
        </div>
        <div className="mt-4 w-full truncate leading-[1.25]" style={{ fontSize: nameSize }}>{team.name}</div>
        <div className="text-[31px] leading-tight">{crime}</div>
        <div className="mt-auto mb-[44px] w-full">
          <div className="text-[42px] leading-none">DUSØR</div>
          <div className="mt-2 text-[31px] leading-tight text-[#9b1c1c]">{reward}</div>
        </div>
      </div>
      <div className="absolute top-[14px] left-1/2 size-[30px] -translate-x-1/2 rounded-full border-4 border-[#1c1207]" style={{ background: 'radial-gradient(circle at 35% 30%, #fff, #7b8494 55%)' }} />
    </motion.div>
  )
}

/** En væg af brædder i skæret fra neonskiltene udenfor. */
const Wall = () => (
  <div className="absolute inset-0 bg-[#2a130b]">
    {Array.from({ length: 10 }, (_, i) => (
      <div key={i} className="absolute inset-y-0 border-r-[7px] border-[#120704]" style={{ left: i * 192, width: 192, background: `linear-gradient(90deg, ${['#5a2c17', '#4d2412', '#633219', '#53290f'][i % 4]}, #3c1b0d)` }}>
        {[40, 1010].map((y) => (
          <span key={y} className="absolute left-1/2 size-[14px] rounded-full bg-[#120704]" style={{ top: y }} />
        ))}
      </div>
    ))}
    <div className="absolute inset-0" style={{ background: 'radial-gradient(ellipse at 0% 50%, #ff2bd688, transparent 45%), radial-gradient(ellipse at 100% 50%, #00f0ff66, transparent 45%), radial-gradient(ellipse at 50% 50%, transparent 40%, #07030dcc 100%)' }} />
  </div>
)
