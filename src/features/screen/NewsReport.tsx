import { motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { REPORT_SECONDS } from '../../core/music'
import type { Report } from '../../core/teamJokes'
import { TeamBadge } from './Scenes'
import { playFx } from './sound'

/** Hvilket indslag er vi nået til? null, så længe oplæseren taler. Hvert hold har lyd på første gang; derefter ruller de i stilhed. */
export function useReport(startsAt: number, count: number): number | null {
  const [index, setIndex] = useState<number | null>(null)
  useEffect(() => {
    if (count === 0) return
    let timer: ReturnType<typeof setTimeout>
    const step = () => {
      const passed = (Date.now() - startsAt) / 1000
      const i = Math.floor(passed / REPORT_SECONDS)
      if (i >= 0) {
        setIndex(i)
        if (i < count && passed - i * REPORT_SECONDS < 1) playFx('nyhed')
      }
      timer = setTimeout(step, Math.max(20, startsAt + (i + 1) * REPORT_SECONDS * 1000 - Date.now() + 5))
    }
    timer = setTimeout(step, 0)
    return () => clearTimeout(timer)
  }, [startsAt, count])
  return index
}

/** Indslaget om ét hold: billedet som pressefoto og en måling, der ikke er til at tage fejl af. */
export function NewsReport({ report: { team, poll, percent } }: { report: Report }) {
  // Inter er ca. 0,62 em bred pr. tegn i den tykke udgave.
  const nameSize = Math.max(50, Math.min(120, Math.floor(1000 / (team.name.length * 0.62))))
  return (
    <motion.div className="absolute inset-x-0 top-[150px] flex h-[600px] items-center gap-[90px] px-[120px] font-extrabold text-white" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.15 }} data-report>
      <motion.div className="shrink-0 bg-white p-[18px]" initial={{ x: -900, rotate: -12 }} animate={{ x: 0, rotate: -3 }} transition={{ type: 'spring', stiffness: 150, damping: 17 }}>
        <div className="overflow-hidden">
          <motion.div initial={{ scale: 1 }} animate={{ scale: 1.12 }} transition={{ duration: REPORT_SECONDS + 1, ease: 'linear' }}>
            <TeamBadge team={team} size={530} />
          </motion.div>
        </div>
      </motion.div>
      <motion.div className="flex min-w-0 flex-1 flex-col gap-12" initial={{ x: 900 }} animate={{ x: 0 }} transition={{ delay: 0.12, type: 'spring', stiffness: 150, damping: 19 }}>
        <div className="truncate leading-[1.2]" style={{ fontSize: nameSize }}>
          {team.name}
        </div>
        <div>
          <div className="mb-4 flex items-end justify-between text-[54px] leading-none">
            <span>{poll}</span>
            <span className="text-[90px] tabular-nums">{percent} %</span>
          </div>
          <div className="h-[70px] bg-white/15">
            {/* Søjlen skyder optimistisk i vejret og falder så på plads. */}
            <motion.div className="h-full origin-left" style={{ background: team.color }} initial={{ scaleX: 0 }} animate={{ scaleX: [0, 0.85, 0.85, percent / 100] }} transition={{ delay: 0.6, duration: 2.2, times: [0, 0.4, 0.65, 1], ease: 'easeInOut' }} />
          </div>
        </div>
      </motion.div>
    </motion.div>
  )
}
