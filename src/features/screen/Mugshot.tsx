import { motion } from 'motion/react'
import { useEffect } from 'react'
import type { Team } from '../../core/types'
import type { Verdict } from '../../core/varCheck'
import { TeamBadge } from './Scenes'
import { playFx } from './sound'

const CHARGE = { null: 'GROFT BROK I FORENING', medhold: 'FRIKENDT', afvist: 'SKYLDIGE I GROFT BROK' }

/** Holdet, der brokker sig, på VAR-tjekkets storskærm (1152 × 648). Bliver protesten afvist, falder tremmerne ned. */
export function Mugshot({ team, verdict }: { team: Team; verdict: Verdict | null }) {
  useEffect(() => void playFx('foto'), [])
  useEffect(() => {
    if (verdict !== 'afvist') return
    const timer = setTimeout(() => playFx('tremmer'), 450) // efter stemplet
    return () => clearTimeout(timer)
  }, [verdict])
  const charge = CHARGE[`${verdict}`]
  // Orbitron er ca. 0,85 em bred pr. tegn.
  const nameSize = Math.max(24, Math.min(58, Math.floor(560 / (team.name.length * 0.85))))
  return (
    <motion.div className="absolute inset-0 overflow-hidden bg-[#cfd6e4] text-[#0b0614]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }} data-mugshot>
      {/* Højdestregerne på væggen */}
      {[200, 190, 180, 170, 160, 150].map((cm, i) => (
        <div key={cm} className="absolute inset-x-0 flex items-center justify-between border-t-[5px] border-[#7c879e] px-6 text-[34px] leading-none text-[#4a5468]" style={{ top: 34 + i * 104 }}>
          <span className="pt-2">{cm}</span>
          <span className="pt-2">{cm}</span>
        </div>
      ))}
      <motion.div className="absolute top-[26px] left-[366px]" initial={{ y: 40, scale: 1.15 }} animate={{ y: 0, scale: 1 }} transition={{ delay: 0.1, duration: 0.3 }}>
        <TeamBadge team={team} size={420} />
      </motion.div>
      {verdict === 'afvist' && (
        <motion.div className="absolute inset-0" initial={{ y: -700 }} animate={{ y: [-700, 0, -26, 0] }} transition={{ delay: 0.28, duration: 0.42, times: [0, 0.45, 0.7, 1] }}>
          {Array.from({ length: 9 }, (_, i) => (
            <div key={i} className="absolute inset-y-0 w-[24px]" style={{ left: 52 + i * 128, background: 'linear-gradient(90deg, #11141b, #7b8494 40%, #1b202b)' }} />
          ))}
          <div className="absolute inset-x-0 top-[24px] h-[26px] bg-[#1b202b]" />
        </motion.div>
      )}
      <motion.div
        className="absolute inset-x-[226px] bottom-[18px] rounded-xl border-[7px] border-[#4a5468] bg-[#0b0614] py-3 text-center text-white"
        initial={{ y: 260, rotate: 4 }}
        animate={{ y: 0, rotate: -1 }}
        transition={{ delay: 0.25, type: 'spring', stiffness: 190, damping: 16 }}
      >
        <div className="text-[24px] leading-tight text-neon-yellow">SAG NR. 31-12-2026</div>
        <div className="truncate px-4 leading-[1.25]" style={{ fontSize: nameSize, color: team.color }}>{team.name}</div>
        <div className="text-[36px] leading-tight" style={{ color: verdict === 'medhold' ? '#39ff88' : verdict === 'afvist' ? '#ff6b84' : '#fff' }}>{charge}</div>
      </motion.div>
      {/* Blitzen */}
      <motion.div className="absolute inset-0 bg-white" initial={{ opacity: 1 }} animate={{ opacity: [1, 0, 0.9, 0] }} transition={{ duration: 0.7, times: [0, 0.25, 0.35, 1] }} />
    </motion.div>
  )
}
