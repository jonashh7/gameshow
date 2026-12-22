/** Neonkassetten fra musikrunden. Spolerne kører, når `spin` er sandt; negativ `speed` spoler tilbage. */
export function Cassette({ spin, speed = 1, className }: { spin: boolean; speed?: number; className?: string }) {
  const reel = (cx: number, tape: number) => (
    <g>
      <circle cx={cx} cy={318} r={tape} fill="#3a1650" stroke="#a855f7" strokeWidth={3} />
      <circle cx={cx} cy={318} r={66} fill="#0b0614" stroke="#00f0ff" strokeWidth={6} />
      <g
        style={{
          transformBox: 'fill-box',
          transformOrigin: 'center',
          animation: `spin ${2.4 / Math.abs(speed)}s linear infinite ${speed < 0 ? 'reverse' : ''}`,
          animationPlayState: spin ? 'running' : 'paused',
        }}
      >
        <circle cx={cx} cy={318} r={46} fill="#fff" />
        <circle cx={cx} cy={318} r={25} fill="#0b0614" />
        {[0, 60, 120, 180, 240, 300].map((a) => (
          <rect key={a} x={cx - 6} y={289} width={12} height={14} fill="#fff" transform={`rotate(${a} ${cx} 318)`} />
        ))}
      </g>
    </g>
  )
  return (
    <svg viewBox="0 0 1000 630" className={className} style={{ overflow: 'visible' }} aria-hidden>
      {/* Glød uden CSS-filter: et filter skal regnes om, hver gang spolerne drejer, og det er tungt på telefoner. */}
      {[60, 36].map((w) => (
        <rect key={w} x={8} y={8} width={984} height={614} rx={44} fill="none" stroke="#ff2bd6" strokeOpacity={0.14} strokeWidth={w} />
      ))}
      <rect x={8} y={8} width={984} height={614} rx={44} fill="#1b0b33" stroke="#ff2bd6" strokeWidth={12} />
      {[
        [48, 48],
        [952, 48],
        [48, 582],
        [952, 582],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={14} fill="#0b0614" stroke="#00f0ff" strokeWidth={4} />
      ))}
      {/* Mærkaten */}
      <rect x={80} y={52} width={840} height={420} rx={24} fill="#fff4e0" />
      <rect x={80} y={208} width={840} height={70} fill="#ff2bd6" />
      <rect x={80} y={278} width={840} height={55} fill="#ff8a3d" />
      <rect x={80} y={333} width={840} height={45} fill="#ffe14d" />
      <rect x={80} y={378} width={840} height={35} fill="#00f0ff" />
      <text x={500} y={158} textAnchor="middle" fontFamily="Monoton, Orbitron, sans-serif" fontSize={88} fill="#1b0b33">
        MIXTAPE 2026
      </text>
      <text x={130} y={450} fontFamily="Orbitron, sans-serif" fontWeight={900} fontSize={34} fill="#1b0b33">
        SIDE A
      </text>
      <text x={870} y={450} textAnchor="end" fontFamily="Orbitron, sans-serif" fontWeight={900} fontSize={34} fill="#1b0b33">
        ÅRETS HITS
      </text>
      {/* Vinduet med spoler */}
      <rect x={220} y={222} width={560} height={192} rx={96} fill="#0b0614" stroke="#1b0b33" strokeWidth={8} />
      <clipPath id="cassette-window">
        <rect x={224} y={226} width={552} height={184} rx={92} />
      </clipPath>
      <g clipPath="url(#cassette-window)">
        {reel(330, 128)}
        {reel(670, 92)}
      </g>
      {/* Bunden */}
      <path d="M230 616 L280 500 H720 L770 616 Z" fill="#0b0614" stroke="#00f0ff" strokeWidth={6} />
      {[345, 425, 575, 655].map((x) => (
        <circle key={x} cx={x} cy={562} r={x === 425 || x === 575 ? 14 : 24} fill="#1b0b33" stroke="#a855f7" strokeWidth={5} />
      ))}
    </svg>
  )
}
