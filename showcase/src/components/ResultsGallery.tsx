import { useCallback, useEffect, useRef, useState } from 'react'

type Figure = {
  src: string
  caption: string
  metric: string
}

const FIGURES: Figure[] = [
  {
    src: '/figures/l2.png',
    caption: 'L2 — unstable saddle leaves the neighborhood',
    metric: 'max |r−r0| ≈ 2.094 AU',
  },
  {
    src: '/figures/l4.png',
    caption: 'L4 — stays near the equilateral point',
    metric: 'max |r−r0| ≈ 7.71×10⁻⁹ AU',
  },
  {
    src: '/figures/l2_kick.png',
    caption: 'L2 + vx kick — still departs (JWST context only)',
    metric: 'max |r−r0| ≈ 2.094 AU',
  },
  {
    src: '/figures/l4_kick.png',
    caption: 'L4 + same kick — short tadpole arc (Trojan analogy)',
    metric: 'max |r−r0| ≈ 2.468×10⁻² AU',
  },
]

export function ResultsGallery() {
  const [open, setOpen] = useState<number | null>(null)
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = listRef.current
    if (!root) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) {
      root.querySelectorAll('.gallery-item').forEach((el) => el.classList.add('is-visible'))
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
      { threshold: 0.15 },
    )
    root.querySelectorAll('.gallery-item').forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])

  const onKey = useCallback((e: KeyboardEvent) => {
    if (e.key === 'Escape') setOpen(null)
  }, [])

  useEffect(() => {
    if (open == null) return
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onKey])

  return (
    <section className="results-section" aria-labelledby="results-h">
      <div className="section-head">
        <h2 id="results-h">Results</h2>
        <p className="section-lede">
          Four real integrations — circular restricted three-body model, RK4, ε = 0.
        </p>
      </div>

      <div className="gallery-grid" ref={listRef}>
        {FIGURES.map((fig, i) => (
          <figure key={fig.src} className="gallery-item">
            <button type="button" className="gallery-frame" onClick={() => setOpen(i)}>
              <img src={fig.src} alt={fig.caption} loading="lazy" />
            </button>
            <figcaption>
              <span>{fig.caption}</span>
              <span className="mono gallery-metric">{fig.metric}</span>
            </figcaption>
          </figure>
        ))}
      </div>

      {open != null ? (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label="Enlarged figure"
          onClick={() => setOpen(null)}
        >
          <div className="lightbox-panel" onClick={(e) => e.stopPropagation()}>
            <img src={FIGURES[open].src} alt={FIGURES[open].caption} />
            <p>{FIGURES[open].caption}</p>
            <button type="button" className="lightbox-close" onClick={() => setOpen(null)}>
              Close
            </button>
          </div>
        </div>
      ) : null}
    </section>
  )
}
