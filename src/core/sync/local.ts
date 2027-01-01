import { emptySnapshot, initialLive, type Snapshot } from '../types'

/**
 * Lokal synk mellem faner/vinduer i samme browser. Det er den hurtige vej, når host
 * og skærm kører på samme laptop, og den virker videre, selvom wifi falder ud.
 */

const key = (showId: string) => `gameshow:${showId}:snapshot`

export function loadLocal(showId: string): Snapshot | null {
  try {
    const raw = localStorage.getItem(key(showId))
    if (!raw) return null
    // Flet med standardværdier, så snapshots fra en ældre version stadig kan læses.
    const s = JSON.parse(raw) as Partial<Snapshot>
    return { ...emptySnapshot(showId), ...s, live: { ...initialLive(), ...s.live } }
  } catch {
    return null
  }
}

export function saveLocal(s: Snapshot) {
  try {
    localStorage.setItem(key(s.showId), JSON.stringify(s))
  } catch {
    // Fuld eller blokeret storage: synk virker stadig via BroadcastChannel/Supabase.
  }
}

/** Flytter en ødelagt lokal kopi væk, så siden kan starte. Den slettes ikke. */
export function setAsideLocal(showId: string) {
  try {
    const raw = localStorage.getItem(key(showId))
    if (raw) localStorage.setItem(`${key(showId)}:ødelagt`, raw)
    localStorage.removeItem(key(showId))
  } catch {
    /* uden lager er der intet at flytte */
  }
}

/**
 * Et vindue, der har stået åbent siden en ældre version, sender snapshots uden de nyeste felter.
 * De må ikke bruges: de kan få siden til at gå ned og overskrive nyere data.
 */
export function isCurrent(s: Snapshot): boolean {
  return 'endText' in s && Object.keys(initialLive()).every((k) => k in (s.live ?? {}))
}

type Msg = { kind: 'snapshot'; snapshot: Snapshot } | { kind: 'hello' }

export function openChannel(showId: string, onSnapshot: (s: Snapshot) => void, onHello: () => void) {
  const ch = new BroadcastChannel(`gameshow:${showId}`)
  ch.onmessage = (ev: MessageEvent<Msg>) => {
    if (ev.data.kind === 'snapshot') {
      if (isCurrent(ev.data.snapshot)) onSnapshot(ev.data.snapshot)
    }
    else if (ev.data.kind === 'hello') onHello()
  }
  return {
    publish: (snapshot: Snapshot) => ch.postMessage({ kind: 'snapshot', snapshot } satisfies Msg),
    hello: () => ch.postMessage({ kind: 'hello' } satisfies Msg),
    close: () => ch.close(),
  }
}
