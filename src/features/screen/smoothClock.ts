/**
 * Lydens ur kommer i små ryk. Billedet følger i stedet skærmens takt og retter sig blidt ind efter lyden,
 * så bevægelser glider. Er de langt fra hinanden, springer billedet straks til lyden.
 * `target` er lydens tid i sekunder, og `ts` er tiden fra requestAnimationFrame i ms.
 */
export function smoothClock() {
  let time = 0
  let seen: number | null = null
  return (target: number, ts: number) => {
    const step = seen === null ? Infinity : (ts - seen) / 1000
    seen = ts
    const error = target - (time + step)
    time = step > 0.1 || Math.abs(error) > 0.06 ? target : time + step + error * 0.05
    return time
  }
}
