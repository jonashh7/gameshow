import { AnimatePresence, motion } from 'motion/react'
import { useEffect, useState } from 'react'
import { INTRO_SECONDS } from '../../core/music'
import { useShow } from '../../core/store'
import { ContentScene } from './ContentScene'
import { Feedback } from './Feedback'
import { IntroScene } from './IntroScene'
import { resolveCues } from '../../core/introCues'
import { showsScoreBar } from '../../core/feedback'
import { canSignUp } from '../../core/types'
import { PauseScene } from './Scenes'
import { ScoreboardScene } from './ScoreboardScene'
import { PowerupPop } from './PowerupPop'
import { WaitingScene } from './WaitingScene'
import { ScoreBar } from './ScoreBar'
import { ScorePops } from './ScorePops'
import { WheelScene } from './WheelScene'
import { WinnerScene } from './WinnerScene'

/** Sand, når introsangen er slut, og slutbilledet har stået et øjeblik. */
function useIntroOver(startedAt: number | null) {
  const [overFor, setOverFor] = useState<number | null>(null)
  useEffect(() => {
    if (startedAt === null) return
    const timer = setTimeout(() => setOverFor(startedAt), Math.max(0, startedAt + (INTRO_SECONDS + 4) * 1000 - Date.now()))
    return () => clearTimeout(timer)
  }, [startedAt])
  return startedAt !== null && overFor === startedAt
}

/** Alt, deltagerskærmen viser lige nu. Bruges både på storskærmen og i kontrolpanelets preview. */
export function ScreenView({ showId }: { showId: string }) {
  const { teams, events, live, title, introCues } = useShow((s) => s.snapshot)
  const introOver = useIntroOver(live.scene === 'intro' ? live.introStartedAt : null)
  const chosen = !live.isLive || (live.scene === 'intro' && live.introStartedAt === null) ? 'waiting' : live.scene
  // Efter introen kommer spillepladen af sig selv, så hosten kan forklare reglerne.
  const scene = chosen === 'intro' && introOver && live.content?.kind === 'map' ? 'content' : chosen
  const bar = showsScoreBar(live, teams)

  return (
    <>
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

      <AnimatePresence>{bar && <ScoreBar key="bar" teams={teams} events={events} />}</AnimatePresence>

      {/* Panikknap: sort skærm lægges øverst med det samme, uden at vente på overgange. */}
      {scene === 'black' && <div className="absolute inset-0 z-10 bg-black" />}

      {live.isLive && scene !== 'black' && scene !== 'intro' && <ScorePops teams={teams} events={events} hidden={scene === 'scoreboard'} raised={bar} />}
      <Feedback events={events} live={live} />
      <PowerupPop teams={teams} hidden={!live.isLive || scene === 'black' || scene === 'intro'} />
    </>
  )
}
