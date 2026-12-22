import { useId } from 'react'

/** Framed rotating-frame sketch for the hero — not a results plot. */
export function OrbitConcept() {
  const uid = useId().replace(/:/g, '')

  return (
    <svg
      className="orbit-concept"
      viewBox="0 0 640 400"
      role="img"
      aria-label="Rotating-frame sketch: Sun, Earth, L2 on the line, L4 ahead on the equilateral arc"
    >
      <defs>
        <radialGradient id={`void-${uid}`} cx="48%" cy="42%" r="72%">
          <stop offset="0%" stopColor="#1a3d5c" />
          <stop offset="55%" stopColor="#0b2438" />
          <stop offset="100%" stopColor="#061420" />
        </radialGradient>
        <radialGradient id={`sun-glow-${uid}`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#f0d89a" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#e8c97a" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#e8c97a" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="640" height="400" fill={`url(#void-${uid})`} />

      <g fill="#d7eefb" opacity="0.7">
        <circle cx="58" cy="46" r="1.3" />
        <circle cx="118" cy="88" r="0.8" />
        <circle cx="512" cy="62" r="1.1" />
        <circle cx="574" cy="128" r="1.5" />
        <circle cx="78" cy="312" r="1" />
        <circle cx="448" cy="338" r="1.2" />
        <circle cx="292" cy="36" r="0.9" />
        <circle cx="188" cy="54" r="0.7" />
        <circle cx="600" cy="250" r="0.8" />
        <circle cx="36" cy="190" r="1" />
        <circle cx="390" cy="48" r="0.6" />
        <circle cx="250" cy="350" r="0.9" />
      </g>

      <text
        x="320"
        y="48"
        textAnchor="middle"
        fill="#e8c97a"
        fontSize="11"
        fontFamily="IBM Plex Mono, monospace"
        fontWeight="600"
        letterSpacing="0.18em"
      >
        ROTATING FRAME
      </text>

      <circle
        className="orbit-concept-ring"
        cx="292"
        cy="214"
        r="128"
        fill="none"
        stroke="#3a6584"
        strokeWidth="1.15"
        strokeDasharray="3 7"
      />

      <circle cx="292" cy="214" r="46" fill={`url(#sun-glow-${uid})`} />
      <circle cx="292" cy="214" r="20" fill="#e8c97a" />
      <text x="292" y="254" textAnchor="middle" fill="#e4d0a0" fontSize="12" fontFamily="Outfit, sans-serif">
        Sun
      </text>

      <circle cx="420" cy="214" r="8" fill="#7ec8e3" />
      <text x="420" y="238" textAnchor="middle" fill="#9fd4ea" fontSize="12" fontFamily="Outfit, sans-serif">
        Earth
      </text>

      <circle className="orbit-concept-l2" cx="486" cy="214" r="5.5" fill="#f0a8a8" />
      <text x="486" y="236" textAnchor="middle" fill="#f0a8a8" fontSize="13" fontFamily="IBM Plex Mono, monospace">
        L2
      </text>
      <path
        className="orbit-concept-depart"
        d="M494 206 C530 178 556 146 576 108"
        fill="none"
        stroke="#f0a8a8"
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength={1}
      />

      <circle className="orbit-concept-l4" cx="356" cy="104" r="5.5" fill="#7ec8e3" />
      <text x="370" y="96" fill="#7ec8e3" fontSize="13" fontFamily="IBM Plex Mono, monospace">
        L4
      </text>
      <path
        className="orbit-concept-hold"
        d="M356 104 C370 116 368 132 354 138 C340 132 338 116 356 104"
        fill="none"
        stroke="#7ec8e3"
        strokeWidth="2.2"
        strokeLinecap="round"
        pathLength={1}
      />
    </svg>
  )
}
