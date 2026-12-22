import type { CaseKey, LagrangeData } from '../data/lagrangeTypes'
import { CASE_KEYS, CASE_LABELS } from '../data/lagrangeTypes'
import type { ProbeSample } from '../lib/interpolate'
import { IconPause, IconPlay } from './icons'
import { OrbitPlot } from './OrbitPlot'

type Props = {
  data: LagrangeData
  caseKey: CaseKey
  onCaseChange: (key: CaseKey) => void
  sample: ProbeSample
  t: number
  duration: number
  playing: boolean
  onSeek: (t: number) => void
  onToggle: () => void
}

function formatDev(v: number) {
  if (v >= 0.1) return v.toFixed(3)
  return v.toExponential(3)
}

export function OrbitDemo({
  data,
  caseKey,
  onCaseChange,
  sample,
  t,
  duration,
  playing,
  onSeek,
  onToggle,
}: Props) {
  const maxDev = data.cases[caseKey].max_dev

  return (
    <section id="demo" className="demo-section" aria-labelledby="demo-h">
      <div className="section-head">
        <h2 id="demo-h">Interactive demo</h2>
        <p className="section-lede">
          Precomputed RK4 trajectories in the rotating frame (20 yr). Default case: L2.
        </p>
      </div>

      <div className="case-toggles" role="tablist" aria-label="Lagrange cases">
        {CASE_KEYS.map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={caseKey === key}
            className={`case-toggle${caseKey === key ? ' is-active' : ''}`}
            onClick={() => onCaseChange(key)}
          >
            {CASE_LABELS[key]}
          </button>
        ))}
      </div>

      <div className="demo-readouts mono">
        <div>
          <span>max |r − r0|</span>
          <strong>{formatDev(maxDev)} AU</strong>
        </div>
        <div>
          <span>kick vx</span>
          <strong>{caseKey.endsWith('kick') ? `${data.meta.kick_vx} AU/yr` : '0'}</strong>
        </div>
        <div>
          <span>time</span>
          <strong>
            {t.toFixed(2)} / {duration.toFixed(0)} yr
          </strong>
        </div>
      </div>

      <div className="demo-stage">
        <OrbitPlot data={data} caseKey={caseKey} sample={sample} />

        <div className="scrubber">
        <button
          type="button"
          className="btn btn-cyan scrubber-play"
          onClick={onToggle}
          aria-label={playing ? 'Pause' : 'Play'}
        >
          {playing ? <IconPause /> : <IconPlay />}
          {playing ? 'Pause' : 'Play'}
        </button>
        <input
          className="scrubber-range"
          type="range"
          min={0}
          max={duration}
          step={duration / 1000 || 0.01}
          value={t}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Orbit time"
        />
        </div>
      </div>
    </section>
  )
}
