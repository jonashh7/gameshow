import type { Team } from '../../core/types'

export function PauseScene() {
  return (
    <div className="absolute inset-0">
      <div className="synth-bg">
        <div className="synth-grid" />
      </div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-8">
        <div className="font-display text-[220px] leading-none neon-cyan">PAUSE</div>
        <div className="font-retro text-[40px] tracking-[0.4em] text-white/80">VI ER SNART TILBAGE</div>
      </div>
    </div>
  )
}

export function TeamBadge({ team, size }: { team: Team; size: number }) {
  if (team.photoUrl) {
    return (
      <img
        src={team.photoUrl}
        alt=""
        className="shrink-0 rounded-2xl object-cover"
        style={{ width: size, height: size, border: `3px solid ${team.color}` }}
      />
    )
  }
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-2xl font-retro font-black text-black"
      style={{ width: size, height: size, background: team.color, fontSize: size * 0.5 }}
    >
      {team.name.trim().charAt(0).toUpperCase() || '?'}
    </div>
  )
}
