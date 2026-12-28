import { createScreenClock } from '../../core/screenClock'
import { useShow } from '../../core/store'

const inScreenTime = createScreenClock()
/** Først når skærmen har været på lidt, ved vi, at en ændring er sket lige nu og ikke før, siden blev åbnet. */
const SETTLE_MS = 2000
let settledAt = Infinity

/** Live-tilstanden med sangenes starttider i skærmens eget ur, så en telefon med et skævt ur kan styre den. */
export const useScreenLive = () =>
  useShow(({ snapshot, status }) => {
    if (settledAt === Infinity && (status === 'online' || status === 'local')) settledAt = performance.now() + SETTLE_MS
    return inScreenTime(snapshot.live, performance.now() > settledAt)
  })
