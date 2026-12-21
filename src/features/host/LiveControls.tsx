import { useShow } from '../../core/store'
import type { Scene } from '../../core/types'

const SCENE_LABEL: Record<Scene, string> = {
  waiting: 'Venteskærm',
  scoreboard: 'Pointtavle',
  pause: 'Pauseskærm',
  black: 'Sort skærm',
  content: 'Runde',
  intro: 'Intro',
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
  const resume = () => show(live.resumeScene ?? 'scoreboard')
  const interrupted = live.scene === 'pause' || live.scene === 'black'

  return (
    <section className="card">
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold tracking-widest text-white/50 uppercase">På skærmen nu</div>
          <div className="flex items-center gap-2 text-xl font-extrabold">
            <span className={`inline-block size-3 rounded-full ${live.isLive ? 'animate-pulse bg-red-500' : 'bg-white/30'}`} />
            {live.isLive ? SCENE_LABEL[onAir] : 'Ikke live (venteskærm)'}
          </div>
        </div>
        {live.isLive ? (
          <button className="btn btn-ghost" onClick={() => dispatch({ type: 'live.set', patch: { isLive: false } })}>
            Afslut live
          </button>
        ) : (
          <button className="btn bg-red-600 px-6 text-lg text-white" onClick={goLive} title="Genvej: L">
            ● Gå live
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        <button className={`btn ${onAir === 'waiting' && live.isLive ? 'btn-on' : 'btn-ghost'}`} disabled={!live.isLive} onClick={() => show('waiting')}>
          Venteskærm
        </button>
        <button
          className={`btn ${onAir === 'intro' ? 'btn-on' : 'btn-ghost'}`}
          disabled={!live.isLive}
          onClick={() => dispatch({ type: 'live.set', patch: { scene: 'intro', introStartedAt: Date.now(), resumeScene: null } })}
          title="Genvej: I"
        >
          {onAir === 'intro' ? 'Start intro forfra' : 'Spil intro'}
        </button>
        <button
          className={`btn ${onAir === 'content' ? 'btn-on' : 'btn-ghost'}`}
          disabled={!live.isLive || !live.content}
          onClick={() => show('content')}
          title="Genvej: R"
        >
          Vis runde
        </button>
        <button
          className={`btn ${onAir === 'scoreboard' ? 'btn-on' : 'btn-ghost'}`}
          disabled={!live.isLive}
          onClick={() => show('scoreboard')}
          title="Genvej: S"
        >
          Vis pointtavle
        </button>
        {interrupted ? (
          <button className="btn btn-pink" disabled={!live.isLive} onClick={resume} title="Genvej: P">
            Fortsæt show
          </button>
        ) : (
          <button className="btn btn-ghost" disabled={!live.isLive} onClick={() => interrupt('pause')} title="Genvej: P">
            Pause show
          </button>
        )}
        <button
          className={`btn ${onAir === 'black' ? 'btn-on' : 'btn-danger'}`}
          disabled={!live.isLive}
          onClick={() => (onAir === 'black' ? resume() : interrupt('black'))}
          title="Genvej: B"
        >
          {onAir === 'black' ? 'Fjern sort' : 'Sort skærm'}
        </button>
      </div>
    </section>
  )
}
