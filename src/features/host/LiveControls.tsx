import { Clapperboard, Hourglass, MonitorOff, Pause, Play, Radio, Sparkles, Square, Trophy, type LucideIcon } from 'lucide-react'
import { useShow } from '../../core/store'
import type { Scene } from '../../core/types'

const SCENE_LABEL: Record<Scene, string> = {
  waiting: 'Venteskærm',
  scoreboard: 'Pointtavle',
  pause: 'Pauseskærm',
  black: 'Sort skærm',
  content: 'Runde',
  intro: 'Intro',
  wheel: 'Lykkehjul',
}

/** "På skærmen nu" + knapperne der styrer deltagerskærmen. */
export function LiveControls() {
  const live = useShow((s) => s.snapshot.live)
  const dispatch = useShow((s) => s.dispatch)
  const onAir: Scene = live.isLive ? live.scene : 'waiting'

  const show = (scene: Scene) => dispatch({ type: 'live.set', patch: { scene, resumeScene: null } })
  const interrupt = (scene: 'pause' | 'black') =>
    dispatch({
      type: 'live.set',
      patch: {
        scene,
        resumeScene: live.scene === 'pause' || live.scene === 'black' ? live.resumeScene : live.scene,
      },
    })
  const goLive = () =>
    dispatch({ type: 'live.set', patch: { isLive: true, scene: 'intro', introStartedAt: Date.now(), resumeScene: null } })
  const playIntro = () => dispatch({ type: 'live.set', patch: { scene: 'intro', introStartedAt: Date.now(), resumeScene: null } })
  const resume = () => show(live.resumeScene ?? 'scoreboard')
  const interrupted = live.scene === 'pause' || live.scene === 'black'

  return (
    <section className={`card ${live.isLive ? 'border-red-500/50' : ''}`}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold tracking-widest text-white/50 uppercase">På skærmen nu</div>
          <div className="flex items-center gap-2 text-xl font-extrabold">
            {live.isLive ? (
              <span className="rounded bg-red-600 px-2 py-0.5 text-sm font-black tracking-wider text-white">● LIVE</span>
            ) : (
              <span className="rounded bg-white/15 px-2 py-0.5 text-sm font-bold tracking-wider text-white/70">OFFLINE</span>
            )}
            {live.isLive ? SCENE_LABEL[onAir] : 'Venteskærm'}
          </div>
        </div>
        {live.isLive ? (
          <button className="btn tone c-slate text-sm" onClick={() => dispatch({ type: 'live.set', patch: { isLive: false } })}>
            <Square size={16} /> Afslut live
          </button>
        ) : (
          <button className="btn tone c-red solid px-6 text-lg" onClick={goLive} title="Genvej: L">
            <Radio size={22} /> Gå live
          </button>
        )}
      </div>

      <div className="grid grid-cols-3 gap-2 lg:grid-cols-6">
        <SceneButton icon={Hourglass} label="Venteskærm" color="c-slate" on={live.isLive && onAir === 'waiting'} disabled={!live.isLive} onClick={() => show('waiting')} />
        <SceneButton
          icon={Sparkles}
          label={onAir === 'intro' ? 'Intro forfra' : 'Spil intro'}
          color="c-purple"
          on={onAir === 'intro'}
          disabled={!live.isLive}
          onClick={playIntro}
          hint="I"
        />
        <SceneButton icon={Clapperboard} label="Vis runde" color="c-cyan" on={onAir === 'content'} disabled={!live.isLive || !live.content} onClick={() => show('content')} hint="R" />
        <SceneButton icon={Trophy} label="Pointtavle" color="c-yellow" on={onAir === 'scoreboard'} disabled={!live.isLive} onClick={() => show('scoreboard')} hint="S" />
        {interrupted && onAir === 'pause' ? (
          <SceneButton icon={Play} label="Fortsæt" color="c-green" on disabled={!live.isLive} onClick={resume} hint="P" />
        ) : (
          <SceneButton icon={Pause} label="Pause" color="c-orange" on={false} disabled={!live.isLive} onClick={() => interrupt('pause')} hint="P" />
        )}
        {onAir === 'black' ? (
          <SceneButton icon={Play} label="Fjern sort" color="c-green" on disabled={!live.isLive} onClick={resume} hint="B" />
        ) : (
          <SceneButton icon={MonitorOff} label="Sort skærm" color="c-red" on={false} disabled={!live.isLive} onClick={() => interrupt('black')} hint="B" />
        )}
      </div>
    </section>
  )
}

function SceneButton(props: {
  icon: LucideIcon
  label: string
  color: string
  on: boolean
  disabled?: boolean
  onClick: () => void
  hint?: string
}) {
  const Icon = props.icon
  return (
    <button
      className={`btn tone ${props.color} ${props.on ? 'is-on' : ''} min-h-20 flex-col gap-1 text-sm`}
      disabled={props.disabled}
      onClick={props.onClick}
      title={props.hint ? `Genvej: ${props.hint}` : undefined}
    >
      <Icon size={26} />
      {props.label}
    </button>
  )
}
