import type { Team } from '../../core/types'
import { TeamBadge } from './Scenes'

/** Stillingen i finalen: alle hold ser ens ud, så ingen kan se, hvem der fører, før vinderen kåres. */
export function SecretScores({ teams }: { teams: Team[] }) {
  const order = [...teams].sort((a, b) => a.sort - b.sort)
  const width = Math.min(620, Math.floor((1760 - (order.length - 1) * 50) / Math.max(order.length, 1)))
  return (
    <div className="absolute inset-0 font-retro font-black" data-secret-scores>
      <div className="synth-bg">
        <div className="synth-grid opacity-30" />
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-[70px] text-center">
        <div className="text-[92px] leading-none neon-pink">STILLINGEN ER HEMMELIG</div>
        <div className="flex justify-center gap-[50px]">
          {order.map((t) => (
            <div key={t.id} className="flex flex-col items-center gap-5 rounded-[44px] border-[6px] bg-black/80 px-6 py-9" style={{ width, borderColor: t.color, boxShadow: `0 0 50px ${t.color}88` }}>
              <TeamBadge team={t} size={Math.min(190, width - 60)} />
              {/* Orbitron er ca. 0,85 em bred pr. tegn. */}
              <div className="flex h-[56px] max-w-full items-center whitespace-nowrap" style={{ color: t.color, fontSize: Math.min(48, Math.floor((width - 70) / (t.name.length * 0.85))) }}>
                {t.name}
              </div>
              <div className="text-[210px] leading-none text-neon-yellow">?</div>
            </div>
          ))}
        </div>
        <div className="text-[46px] leading-none text-white">POINTENE AFSLØRES, NÅR VINDEREN KÅRES</div>
      </div>
    </div>
  )
}
