import { useEffect, useState } from 'react'
import { musicLevel } from '../../core/music'
import { useShow } from '../../core/store'
import { setMusicLevel, startMusic } from './sound'

/** Lav musik under showet, når der ikke er andet at høre. Kun på storskærmen. */
export function BackgroundMusic() {
  const live = useShow((s) => s.snapshot.live)
  const [now, setNow] = useState(() => Date.now())
  // Vurderes med det aktuelle klokkeslæt, hver gang skærmen skifter, og når en sang er slut.
  const { level, recheckAt } = musicLevel(live, Math.max(now, live.introStartedAt ?? 0, live.winnerAt ?? 0))

  useEffect(() => startMusic(), [])
  const volume = live.musicVolume / 50 // 50 på skyderen = normal styrke
  useEffect(() => setMusicLevel(level * volume), [level, volume])
  useEffect(() => {
    if (recheckAt === null) return
    const timer = setTimeout(() => setNow(Date.now()), Math.max(0, recheckAt - Date.now()) + 50)
    return () => clearTimeout(timer)
  }, [recheckAt])
  return null
}
