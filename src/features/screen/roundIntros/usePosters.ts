import { useEffect, useRef } from 'react'
import type { Team } from '../../../core/types'
import { makePosters, type Face, type Poster } from './posters'

/** Holdenes billeder på små plakater, klar til at blive tegnet bag cowboyerne. */
export function usePosters(teams: Team[]) {
  const posters = useRef<Poster[]>([])
  const faces = JSON.stringify(teams.map((team) => [team.photoUrl, team.color, team.name]))
  useEffect(() => {
    let gone = false
    void makePosters(JSON.parse(faces) as Face[]).then((made) => !gone && (posters.current = made))
    return () => void (gone = true)
  }, [faces])
  return posters
}
