import { Particles } from './Particles'
import { paintBurst } from './particlePaint'

/** Neon-konfetti der eksploderer fra midten. */
export const Burst = () => <Particles seconds={4} paint={paintBurst} className="top-1/2 left-1/2 h-[1080px] w-[1920px] -translate-1/2" />
