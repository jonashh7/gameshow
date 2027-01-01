import { motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { NEWS } from '../../core/music'
import { mouthAt } from './newsMouth'
import { smoothClock } from './smoothClock'

const SKIN = '#f2b48f'
const SHADE = '#d98f72'
const HAIR = '#6d28d9'
const HAIR_DARK = '#3b1080'
const JACKET = '#0e7490'

const f = (n: number) => n.toFixed(1)

/** Læberne og munden indeni. `w` er den halve bredde, `open` hvor langt der er mellem læberne, og `smile` løfter mundvigene. */
function lips(w: number, open: number, smile: number) {
  const top = 352 - open * 0.25
  const low = 352 + open * 0.75
  const y = 352 - smile
  const gap = Math.min(1, open / 6) * 2 // lukkede læber må ikke have en sprække
  return {
    outer: `M${f(350 - w - 5)} ${f(y)} Q${f(350 - w * 0.5)} ${f(top - 15)} 350 ${f(top - 9)} Q${f(350 + w * 0.5)} ${f(top - 15)} ${f(350 + w + 5)} ${f(y)} Q${f(350 + w * 0.6)} ${f(low + 14)} 350 ${f(low + 14)} Q${f(350 - w * 0.6)} ${f(low + 14)} ${f(350 - w - 5)} ${f(y)}Z`,
    inner: `M${f(350 - w)} ${f(y)} Q350 ${f(top - open * 0.25)} ${f(350 + w)} ${f(y)} Q${f(350 + w * 0.5)} ${f(low + gap)} 350 ${f(low + gap)} Q${f(350 - w * 0.5)} ${f(low + gap)} ${f(350 - w)} ${f(y)}Z`,
    low,
  }
}

/** Ansigtet. Hagen følger med ned, når munden åbnes. */
const face = (jaw: number) => `M232 235 C232 330 262 ${f(392 + jaw * 0.6)} 312 ${f(420 + jaw)} Q350 ${f(440 + jaw)} 388 ${f(420 + jaw)} C438 ${f(392 + jaw * 0.6)} 468 330 468 235 C468 130 232 130 232 235Z`

/** Tegnet nyhedsvært i studiet. Munden følger stemmen (scripts/make-news.py). Billedet på skærmen ved siden af gives som `children`. */
export function Newsreader({ now, children, mask = false }: { now: () => number; children: ReactNode; /** Body Slam-udgaven: værten har wrestlingmaske på og lader som ingenting. */ mask?: boolean }) {
  const svg = useRef<SVGSVGElement>(null)
  useEffect(() => {
    const part = (name: string) => svg.current!.querySelector(`[data-part="${name}"]`)!
    const [head, body, skin, outer, inner, clip, tongue, lids, eyes, brows] = ['head', 'body', 'face', 'outer', 'inner', 'clip', 'tongue', 'lids', 'eyes', 'brows'].map(part)
    const clock = smoothClock()
    let raf = 0
    let nod = 0
    let brow = 0
    const frame = (ts: number) => {
      const t = clock(now(), ts)
      const m = mouthAt(t)
      const { outer: o, inner: i, low } = lips(m.width, m.open, m.smile)
      outer.setAttribute('d', o)
      inner.setAttribute('d', i)
      clip.setAttribute('d', i)
      tongue.setAttribute('cy', f(low + 6))
      skin.setAttribute('d', face(m.open * 0.4))
      // Et nik på de kraftige ord, og løftede bryn når en ny sætning begynder
      nod += (m.loud - nod) * 0.12
      const fresh = NEWS.lines.some((l) => t >= l.at - 0.1 && t < l.at + 0.7)
      brow += ((fresh ? 1 : 0) - brow) * 0.15
      head.setAttribute('transform', `translate(${f(Math.sin(t * 0.9) * 5)} ${f(nod * 7 + Math.sin(t * 1.7) * 2)}) rotate(${f(Math.sin(t * 0.63) * 1.8 + Math.sin(t * 2.1) * nod * 1.4)} 350 440)`)
      body.setAttribute('transform', `translate(0 ${f(Math.sin(t * 1.7) * 2 - 50)})`)
      brows.setAttribute('transform', `translate(0 ${f(-9 * brow)})`)
      eyes.setAttribute('transform', `translate(${f(Math.sin(t * 0.5) * 2)} 0)`)
      // Et blink cirka hvert tredje sekund
      const blink = Math.max(0, 1 - Math.abs(((t + 100) % 2.9) - 0.1) / 0.09)
      lids.setAttribute('transform', `translate(0 ${f(blink * 40)})`)
      raf = requestAnimationFrame(frame)
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [now])

  return (
    <motion.div className="absolute inset-0 origin-[35%_40%]" initial={{ scale: 1 }} animate={{ scale: 1.05 }} transition={{ duration: 8, ease: 'linear' }}>
      {/* Skærmen i studiet */}
      <div className="absolute top-[120px] left-[960px] flex h-[520px] w-[860px] items-center justify-center overflow-hidden border-[8px] border-neon-cyan bg-[#070d24]" style={{ boxShadow: '0 0 60px #00f0ff88' }}>
        <div className="flex h-[440px] w-[780px] items-center justify-center [&>svg]:max-h-full [&>svg]:max-w-full">{children}</div>
      </div>

      <svg ref={svg} viewBox="0 0 700 760" className="absolute top-[20px] left-[215px] h-[830px] w-[764px]">
        <defs>
          <clipPath id="news-mouth"><path data-part="clip" /></clipPath>
          <clipPath id="news-eyes"><ellipse cx="300" cy="262" rx="27" ry="19" /><ellipse cx="400" cy="262" rx="27" ry="19" /></clipPath>
          <linearGradient id="news-hair" x1="0" x2="1"><stop offset="0" stopColor="#ff2bd6" /><stop offset="0.22" stopColor={HAIR} /><stop offset="0.8" stopColor={HAIR} /><stop offset="1" stopColor="#00c8ff" /></linearGradient>
          <linearGradient id="news-jacket" x1="0" x2="1"><stop offset="0" stopColor="#c026d3" /><stop offset="0.25" stopColor={JACKET} /><stop offset="0.8" stopColor={JACKET} /><stop offset="1" stopColor="#22d3ee" /></linearGradient>
        </defs>

        {/* Krop */}
        <g data-part="body">
          <path d="M60 780 C70 610 130 560 250 528 L450 528 C570 560 630 610 640 780Z" fill="url(#news-jacket)" />
          <path d="M262 526 L350 720 L438 526Z" fill="#fff7fb" />
          <path d="M304 400 H396 V508 Q396 540 350 566 Q304 540 304 508Z" fill={SHADE} />
          <path d="M250 524 L212 580 L262 604 L240 640 L350 770 L286 540Z M450 524 L488 580 L438 604 L460 640 L350 770 L414 540Z" fill="#155e75" />
          <circle cx="282" cy="700" r="9" fill="#ffe14d" />
        </g>

        <g data-part="head">
          {/* Håret bagved */}
          <path d="M350 82 C205 78 172 190 178 300 C182 380 172 420 156 452 C205 486 262 474 284 440 L416 440 C438 474 495 486 544 452 C528 420 518 380 522 300 C528 190 495 78 350 82Z" fill="url(#news-hair)" />
          <path d="M232 250 C222 340 236 410 284 440 L416 440 C464 410 478 340 468 250Z" fill={HAIR_DARK} />
          <path data-part="face" fill={mask ? '#ffd21f' : SKIN} />
          <ellipse cx="272" cy="318" rx="26" ry="15" fill="#f58f8f" opacity="0.45" />
          <ellipse cx="428" cy="318" rx="26" ry="15" fill="#f58f8f" opacity="0.45" />
          <path d="M352 262 Q366 300 358 312 Q350 318 340 312" fill="none" stroke={SHADE} strokeWidth="6" strokeLinecap="round" />

          {mask && (
            <g stroke="#1a0630" strokeWidth="6" strokeLinejoin="round">
              <path d="M350 300 L262 322 L240 372 L292 352 L300 398 L350 352 L400 398 L408 352 L460 372 L438 322Z" fill="#c1121f" />
              <ellipse cx="350" cy="354" rx="66" ry="40" fill={SKIN} />
              <path d="M350 270 Q338 214 262 222 Q238 262 268 292 Q320 304 350 270 Q380 304 432 292 Q462 262 438 222 Q362 214 350 270Z" fill="#c1121f" />
            </g>
          )}

          {/* Øjne */}
          <g clipPath="url(#news-eyes)">
            <rect x="260" y="230" width="180" height="60" fill="#fff" />
            <g data-part="eyes">
              {[300, 400].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="262" r="16" fill="#0891b2" />
                  <circle cx={x} cy="262" r="8" fill="#0b0614" />
                  <circle cx={x + 6} cy="256" r="4.5" fill="#fff" />
                </g>
              ))}
            </g>
            <rect data-part="lids" x="260" y="203" width="180" height="42" fill="#c084fc" />
          </g>
          <path d="M270 258 Q300 230 330 258 M370 258 Q400 230 430 258" fill="none" stroke="#1e0b3a" strokeWidth="7" strokeLinecap="round" />
          <path d="M272 256 L259 246 M428 256 L441 246" stroke="#1e0b3a" strokeWidth="6" strokeLinecap="round" />

          {/* Mund */}
          <path data-part="outer" fill="#e11d48" />
          <path data-part="inner" fill="#4a0418" />
          <g clipPath="url(#news-mouth)">
            <rect x="290" y="322" width="120" height="25" rx="6" fill="#fff" />
            <ellipse data-part="tongue" cx="350" rx="26" ry="13" fill="#fb7185" />
          </g>

          {/* Pandehår og øreringe */}
          <path d="M224 290 C222 225 248 206 300 194 C352 182 392 160 402 128 C416 172 462 196 476 290 C506 190 470 92 350 92 C230 92 194 190 224 290Z" fill="url(#news-hair)" />
          <path d="M392 122 C376 152 330 168 286 176 M402 122 C416 152 442 168 458 192" fill="none" stroke="#a855f7" strokeWidth="6" strokeLinecap="round" />
          <path data-part="brows" d="M266 224 Q298 204 330 220 M370 220 Q402 204 434 224" fill="none" stroke={HAIR_DARK} strokeWidth="9" strokeLinecap="round" />
          {[222, 478].map((x) => (
            <path key={x} d={`M${x} 336 l7 15 16 2 -12 11 3 16 -14 -8 -14 8 3 -16 -12 -11 16 -2Z`} fill="#ffe14d" />
          ))}
        </g>
      </svg>

      {/* Bordet med manuskript og kop. Resten ligger bag overskriften. */}
      <div className="absolute inset-x-[-100px] top-[672px] h-[400px] border-t-[8px] border-neon-pink bg-[#101a3d]" style={{ boxShadow: '0 -6px 50px #ff2bd688' }} />
      <div className="absolute top-[652px] left-[180px] h-[36px] w-[210px] -skew-x-12 bg-white" />
      <div className="absolute top-[596px] left-[845px] h-[84px] w-[70px] rounded-b-2xl bg-neon-yellow" />
    </motion.div>
  )
}
