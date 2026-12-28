import { useEffect } from 'react'

/** Holder enhedens skærm tændt, så længe siden er fremme. Browseren slipper låsen, når man skifter væk, så den tages igen bagefter. */
export function useWakeLock(on: boolean) {
  useEffect(() => {
    if (!on || !('wakeLock' in navigator)) return
    let lock: WakeLockSentinel | null = null
    let stopped = false
    const take = async () => {
      if (stopped || document.visibilityState !== 'visible' || (lock && !lock.released)) return
      try {
        lock = await navigator.wakeLock.request('screen')
        if (stopped) void lock.release()
      } catch {
        /* f.eks. strømsparetilstand: så gælder enhedens egen autolås */
      }
    }
    void take()
    document.addEventListener('visibilitychange', take)
    // Nogle telefoner giver først lov, når man har rørt skærmen.
    document.addEventListener('pointerup', take)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', take)
      document.removeEventListener('pointerup', take)
      void lock?.release()
    }
  }, [on])
}
