import { LINKS } from '../data/links'
import { IconGitHub, IconPlay } from './icons'
import { OrbitConcept } from './OrbitConcept'

type Props = {
  onPlayOrbits: () => void
  playDisabled?: boolean
}

export function Hero({ onPlayOrbits, playDisabled }: Props) {
  return (
    <header className="hero">
      <div className="hero-copy">
        <p className="brand">Computational physics · Sun–Earth Lagrange points</p>
        <h1>L2 leaves. L4 stays.</h1>
        <p className="hero-lede">
          A massless probe at Sun–Earth Lagrange points in the circular restricted three-body
          problem — unstable L2 versus co-orbital L4, with and without a small kick.
        </p>
        <div className="hero-actions">
          <button
            type="button"
            className="btn btn-cyan"
            onClick={onPlayOrbits}
            disabled={playDisabled}
          >
            <IconPlay />
            Play orbits
          </button>
          <a
            className="btn btn-ghost"
            href={LINKS.githubRepo}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconGitHub />
            GitHub
          </a>
        </div>
      </div>

      <button
        type="button"
        className="hero-visual"
        onClick={onPlayOrbits}
        disabled={playDisabled}
        aria-label="Play orbits"
      >
        <OrbitConcept />
        <span className="hero-visual-caption mono">Rotating frame · click to play</span>
      </button>
    </header>
  )
}
