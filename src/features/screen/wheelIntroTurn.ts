/** Hjulets fart gennem introen: [sekund i sangen, omdrejninger pr. sekund]. Farten ændres jævnt imellem. */
const SPEED: [number, number][] = [
  [4.35, 0],
  [4.7, 1.4],
  [6.8, 0.45],
  [8.6, 0.16],
  [13.6, 0.16],
  [16.4, 1.5],
  [16.7, 1.5],
  [18.1, 0],
]

/** Omdrejninger til og med `t`. */
function turned(t: number): number {
  let sum = 0
  for (let i = 1; i < SPEED.length; i++) {
    const [a, va] = SPEED[i - 1]
    const [b, vb] = SPEED[i]
    if (t <= a) break
    const s = Math.min(t, b) - a
    sum += va * s + ((vb - va) * s * s) / (2 * (b - a))
  }
  return sum
}
const TOTAL = turned(Infinity)

/** Hjulets stilling `t` sekunder inde i sangen. Det ender præcis på `rest`, hvor selve hjulspillet begynder. */
export const introTurn = (t: number, rest: number) => rest - (TOTAL - turned(t))
