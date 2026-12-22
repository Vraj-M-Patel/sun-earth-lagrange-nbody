import { useEffect, useRef } from 'react'
import { LINKS } from '../data/links'

const BEATS = [
  {
    title: 'Set up',
    body: 'Circular Sun–Earth orbit in the CoM frame; place a massless probe at L2 (quintic) or L4 (equilateral).',
  },
  {
    title: 'Integrate',
    body: 'RK4 N-body with G = 4π² (AU, yr, Msun), ε = 0, 20 years — optional vx kick of 5×10⁻⁴ AU/yr.',
  },
  {
    title: 'Rotate',
    body: 'Transform into the frame that turns with Earth so equilibria sit still; compare departure vs. bound arcs.',
  },
] as const

export function HowItWorks() {
  const listRef = useRef<HTMLOListElement>(null)

  useEffect(() => {
    const root = listRef.current
    if (!root) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      root.querySelectorAll('.how-beat').forEach((el) => el.classList.add('is-visible'))
      return
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible')
            io.unobserve(entry.target)
          }
        }
      },
      { threshold: 0.2, rootMargin: '0px 0px -8% 0px' },
    )

    root.querySelectorAll('.how-beat').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <section className="how-section" aria-labelledby="how-h">
      <div className="section-head">
        <h2 id="how-h">How it works</h2>
        <a className="section-link" href={LINKS.githubRepo} target="_blank" rel="noopener noreferrer">
          Source on GitHub →
        </a>
      </div>
      <ol className="how-grid" ref={listRef}>
        {BEATS.map((beat, i) => (
          <li key={beat.title} className="how-beat" style={{ transitionDelay: `${i * 90}ms` }}>
            <span className="how-index mono">{String(i + 1).padStart(2, '0')}</span>
            <h3>{beat.title}</h3>
            <p>{beat.body}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
