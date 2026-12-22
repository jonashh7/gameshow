import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router'
import { useShow } from '../../core/store'
import { ContentScene } from './ContentScene'
import { INTRO_SRC, IntroScene } from './IntroScene'
import { resolveCues } from '../../core/introCues'
import { canSignUp } from '../../core/types'
import { PauseScene, ScoreboardScene } from './Scenes'
import { PowerupPop } from './PowerupPop'
import { WaitingScene } from './WaitingScene'
import { ScorePops } from './ScorePops'
import { Stage } from './Stage'
import { WheelScene } from './WheelScene'
import { WinnerScene } from './WinnerScene'

/** Deltagerskærmen. Viser KUN det, hosten har sendt live. Ingen knapper, ingen svar. */
export function ScreenPage() {
  const { showId = '' } = useParams()
  const connect = useShow((s) => s.connect)
  const { teams, events, live, title, introCues } = useShow((s) => s.snapshot)

  // Hent introsangen med det samme, så den er klar, når hosten går live.
  useEffect(() => {
    const a = new Audio(INTRO_SRC)
    a.preload = 'auto'
  }, [])
  const [started, setStarted] = useState(false)

  useEffect(() => connect(showId), [connect, showId])
  useEffect(() => {
    document.title = 'Skærm · Gameshow'
  }, [])

  const scene = !live.isLive || (live.scene === 'intro' && live.introStartedAt === null) ? 'waiting' : live.scene

  return (
    <Stage>
      <AnimatePresence mode="sync">
        <motion.div
          key={scene}
          className="absolute inset-0"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6 }}
        >
          {scene === 'intro' && (
            <IntroScene startedAt={live.introStartedAt!} title={title} teams={teams} cues={resolveCues(introCues)} />
          )}
          {scene === 'waiting' && <WaitingScene showId={showId} teams={teams} signup={canSignUp(live)} />}
          {scene === 'pause' && <PauseScene />}
          {scene === 'scoreboard' && <ScoreboardScene teams={teams} events={events} />}
          {scene === 'wheel' && <WheelScene wheel={live.wheel} teams={teams} />}
          {scene === 'winner' && <WinnerScene key={live.winnerAt} startedAt={live.winnerAt ?? 0} teams={teams} events={events} />}
          {scene === 'content' && <ContentScene content={live.content} teams={teams} />}
        </motion.div>
      </AnimatePresence>

      {/* Panikknap: sort skærm lægges øverst med det samme, uden at vente på overgange. */}
      {scene === 'black' && <div className="absolute inset-0 z-10 bg-black" />}

      {live.isLive && scene !== 'black' && scene !== 'intro' && <ScorePops teams={teams} events={events} />}
      <PowerupPop teams={teams} hidden={!live.isLive || scene === 'black' || scene === 'intro'} />

      {!started && (
        // Browsere kræver et klik før lyd og fuldskærm. Klikket låser begge op.
        <button
          className="absolute inset-0 flex cursor-pointer items-end justify-center bg-black/30 pb-[180px]"
          onClick={() => {
            setStarted(true)
            void document.documentElement.requestFullscreen?.().catch(() => {})
          }}
        >
          <span className="rounded-full border-2 border-neon-cyan bg-black/80 px-14 py-6 font-retro text-[40px] text-neon-cyan">
            Klik for fuldskærm og lyd
          </span>
        </button>
      )}
    </Stage>
  )
}
