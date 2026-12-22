import { useEffect, useState } from 'react'
import { Hero } from './components/Hero'
import { HowItWorks } from './components/HowItWorks'
import { OrbitDemo } from './components/OrbitDemo'
import { ResultsGallery } from './components/ResultsGallery'
import { SiteFooter } from './components/SiteFooter'
import type { CaseKey, LagrangeData } from './data/lagrangeTypes'
import { isLagrangeData } from './data/lagrangeTypes'
import { useOrbitPlayback } from './hooks/useOrbitPlayback'

const DATA_URL = '/data/lagrange.json'

export default function App() {
  const [data, setData] = useState<LagrangeData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [caseKey, setCaseKey] = useState<CaseKey>('l2')
  const playback = useOrbitPlayback(data, caseKey, { wallDurationSec: 10 })

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const res = await fetch(DATA_URL, { cache: 'no-cache' })
        if (!res.ok) throw new Error(`Could not load ${DATA_URL} (HTTP ${res.status})`)
        const json: unknown = await res.json()
        if (!isLagrangeData(json)) throw new Error('lagrange.json is missing cases/samples')
        if (!cancelled) {
          setData(json)
          setError(null)
        }
      } catch (e) {
        if (!cancelled) {
          setData(null)
          setError(e instanceof Error ? e.message : 'Failed to load orbit data')
        }
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const playOrbits = () => {
    document.getElementById('demo')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    playback.play()
  }

  const onCaseChange = (key: CaseKey) => {
    setCaseKey(key)
    playback.seek(0)
    playback.pause()
  }

  return (
    <main>
      <Hero onPlayOrbits={playOrbits} playDisabled={!data} />

      {error ? <p className="status">Error: {error}</p> : null}
      {!error && !data ? <p className="status loading-pulse">Loading orbits…</p> : null}

      {data && playback.sample ? (
        <OrbitDemo
          data={data}
          caseKey={caseKey}
          onCaseChange={onCaseChange}
          sample={playback.sample}
          t={playback.t}
          duration={playback.duration}
          playing={playback.playing}
          onSeek={playback.seek}
          onToggle={playback.toggle}
        />
      ) : null}

      <HowItWorks />
      <ResultsGallery />
      <SiteFooter />
    </main>
  )
}
