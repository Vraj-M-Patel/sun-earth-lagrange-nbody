import { useEffect, useRef, useState } from 'react'
import type { CaseKey, LagrangeData } from '../data/lagrangeTypes'
import type { ProbeSample } from '../lib/interpolate'

type Props = {
  data: LagrangeData
  caseKey: CaseKey
  sample: ProbeSample
}

export type PlotBounds = {
  minX: number
  maxX: number
  minY: number
  maxY: number
}

function squareBounds(minX: number, maxX: number, minY: number, maxY: number, floor: number): PlotBounds {
  const cx = (minX + maxX) / 2
  const cy = (minY + maxY) / 2
  const half = Math.max((maxX - minX) / 2, (maxY - minY) / 2, floor)
  return { minX: cx - half, maxX: cx + half, minY: cy - half, maxY: cy + half }
}

/** Camera target: frame the flown trail. L2 keeps Sun/Earth; L4 stays on the neighborhood until the end. */
export function plotBounds(data: LagrangeData, caseKey: CaseKey, sample: ProbeSample): PlotBounds {
  const series = data.cases[caseKey]
  const end = Math.max(1, Math.min(sample.index + 1, series.x.length))
  const xs = series.x.slice(0, end)
  const ys = series.y.slice(0, end)
  const local = caseKey.startsWith('l4')
  const duration = data.t[data.t.length - 1] ?? 0
  const zoomedOut = local && sample.t >= duration - 1e-6
  const marker = local ? data.bodies.l4 : data.bodies.l2
  xs.push(sample.x, marker[0])
  ys.push(sample.y, marker[1])
  if (!local || zoomedOut) {
    xs.push(data.bodies.sun[0], data.bodies.earth[0])
    ys.push(data.bodies.sun[1], data.bodies.earth[1])
  }

  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  let minY = Math.min(...ys)
  let maxY = Math.max(...ys)
  const padX = (maxX - minX) * 0.18 || (local && !zoomedOut ? 0.003 : 0.08)
  const padY = (maxY - minY) * 0.18 || (local && !zoomedOut ? 0.003 : 0.08)
  const floor = local && !zoomedOut ? 0.004 : local ? 0.62 : 0.28
  return squareBounds(minX - padX, maxX + padX, minY - padY, maxY + padY, floor)
}

function easeBounds(current: PlotBounds, target: PlotBounds, dt: number): PlotBounds {
  const a = 1 - Math.exp(-dt / 0.42)
  const next = {
    minX: current.minX + (target.minX - current.minX) * a,
    maxX: current.maxX + (target.maxX - current.maxX) * a,
    minY: current.minY + (target.minY - current.minY) * a,
    maxY: current.maxY + (target.maxY - current.maxY) * a,
  }
  const drift =
    Math.abs(next.minX - target.minX) +
    Math.abs(next.maxX - target.maxX) +
    Math.abs(next.minY - target.minY) +
    Math.abs(next.maxY - target.maxY)
  return drift < 1e-4 ? target : next
}

function trailPath(
  series: { x: number[]; y: number[] },
  sample: ProbeSample,
  sx: (x: number) => number,
  sy: (y: number) => number,
) {
  const parts: string[] = []
  const last = Math.min(sample.index, series.x.length - 1)
  for (let i = 0; i <= last; i++) {
    parts.push(`${i === 0 ? 'M' : 'L'}${sx(series.x[i]).toFixed(2)},${sy(series.y[i]).toFixed(2)}`)
  }
  const tipX = sx(sample.x)
  const tipY = sy(sample.y)
  const prevX = sx(series.x[last])
  const prevY = sy(series.y[last])
  if (Math.hypot(tipX - prevX, tipY - prevY) > 0.05) {
    parts.push(`L${tipX.toFixed(2)},${tipY.toFixed(2)}`)
  }
  return parts.join(' ')
}

function mapper(bounds: PlotBounds, x0: number, y0: number, w: number, h: number) {
  const sx = (x: number) => x0 + ((x - bounds.minX) / (bounds.maxX - bounds.minX)) * w
  const sy = (y: number) => y0 + h - ((y - bounds.minY) / (bounds.maxY - bounds.minY)) * h
  return { sx, sy }
}

function inView(x: number, y: number, bounds: PlotBounds, pad = 0.08) {
  const dx = (bounds.maxX - bounds.minX) * pad
  const dy = (bounds.maxY - bounds.minY) * pad
  return x >= bounds.minX - dx && x <= bounds.maxX + dx && y >= bounds.minY - dy && y <= bounds.maxY + dy
}

function axisTicks(min: number, max: number, count = 4) {
  const span = max - min
  if (!(span > 0)) return [min]
  const raw = span / count
  const mag = 10 ** Math.floor(Math.log10(raw))
  const step = [1, 2, 2.5, 5, 10].map((s) => s * mag).find((s) => s >= raw * 0.9) ?? mag * 10
  const start = Math.ceil((min + step * 0.15) / step) * step
  const ticks: number[] = []
  for (let v = start; v <= max - step * 0.15; v += step) ticks.push(Number(v.toFixed(8)))
  return ticks
}

function tickLabel(v: number, span: number) {
  if (span < 0.02) return v.toFixed(4)
  if (span < 0.2) return v.toFixed(3)
  return v.toFixed(2)
}

export function OrbitPlot({ data, caseKey, sample }: Props) {
  const w = 640
  const h = 420
  const localCase = caseKey.startsWith('l4')
  const m = localCase ? 50 : 36
  const target = plotBounds(data, caseKey, sample)
  const targetRef = useRef(target)
  targetRef.current = target
  const sampleRef = useRef(sample)
  sampleRef.current = sample
  const [view, setView] = useState(target)

  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reduce) return
    let raf = 0
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const goal = targetRef.current
      const probe = sampleRef.current
      setView((prev) => {
        const marginX = (prev.maxX - prev.minX) * 0.08
        const marginY = (prev.maxY - prev.minY) * 0.08
        const crowded =
          probe.x < prev.minX + marginX ||
          probe.x > prev.maxX - marginX ||
          probe.y < prev.minY + marginY ||
          probe.y > prev.maxY - marginY
        return easeBounds(prev, goal, crowded ? dt * 1.8 : dt)
      })
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [caseKey])

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setView(targetRef.current)
    }
  }, [caseKey, sample.t, sample.x, sample.y])

  const b = view
  const { sx, sy } = mapper(b, m, m, w - 2 * m, h - 2 * m)
  const sunXY = { x: sx(data.bodies.sun[0]), y: sy(data.bodies.sun[1]) }
  const earthXY = { x: sx(data.bodies.earth[0]), y: sy(data.bodies.earth[1]) }
  const sunOn = inView(data.bodies.sun[0], data.bodies.sun[1], b)
  const earthOn = inView(data.bodies.earth[0], data.bodies.earth[1], b)
  const orbitR = Math.hypot(earthXY.x - sunXY.x, earthXY.y - sunXY.y)
  const marker = caseKey.startsWith('l4') ? data.bodies.l4 : data.bodies.l2
  const markerXY = { x: sx(marker[0]), y: sy(marker[1]) }
  const probeXY = { x: sx(sample.x), y: sy(sample.y) }
  const local = caseKey.startsWith('l4')
  const series = data.cases[caseKey]
  const trail = trailPath(series, sample, sx, sy)
  const span = b.maxX - b.minX
  const neighborhood = local && span < 0.2
  const xTicks = neighborhood ? axisTicks(b.minX, b.maxX) : []
  const yTicks = neighborhood ? axisTicks(b.minY, b.maxY) : []

  return (
    <svg className="orbit-plot" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Rotating-frame orbit">
      <defs>
        <radialGradient id="plot-sky" cx="50%" cy="42%" r="70%">
          <stop offset="0%" stopColor="#123049" />
          <stop offset="100%" stopColor="#061624" />
        </radialGradient>
        <radialGradient id="sun-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#e8c97a" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#e8c97a" stopOpacity="0" />
        </radialGradient>
        <clipPath id="plot-clip">
          <rect width={w} height={h} />
        </clipPath>
      </defs>
      <rect width={w} height={h} fill="url(#plot-sky)" />
      <g clipPath="url(#plot-clip)">
        {neighborhood
          ? xTicks.map((x) => (
              <g key={`x-${x}`}>
                <line x1={sx(x)} y1={m} x2={sx(x)} y2={h - m} className="orbit-axis" />
                <text x={sx(x)} y={h - 14} textAnchor="middle" className="orbit-tick mono">
                  {tickLabel(x, span)}
                </text>
              </g>
            ))
          : null}
        {neighborhood
          ? yTicks.map((y) => (
              <g key={`y-${y}`}>
                <line x1={m} y1={sy(y)} x2={w - m} y2={sy(y)} className="orbit-axis" />
                <text x={m - 6} y={sy(y) + 3} textAnchor="end" className="orbit-tick mono">
                  {tickLabel(y, span)}
                </text>
              </g>
            ))
          : null}
        {sunOn && earthOn ? <circle cx={sunXY.x} cy={sunXY.y} r={orbitR} className="orbit-guide" /> : null}
        {sunOn ? <circle cx={sunXY.x} cy={sunXY.y} r={34} fill="url(#sun-glow)" /> : null}
        <circle
          cx={markerXY.x}
          cy={markerXY.y}
          r={4}
          className={local ? 'mark-l4' : 'mark-l2'}
        />
        <path d={trail} className="orbit-trail" fill="none" />
        {sunOn ? <circle cx={sunXY.x} cy={sunXY.y} r={14} className="body-sun" /> : null}
        {earthOn ? <circle cx={earthXY.x} cy={earthXY.y} r={7} className="body-earth" /> : null}
        <circle cx={probeXY.x} cy={probeXY.y} r={8.5} className="body-probe-ring" />
        <circle cx={probeXY.x} cy={probeXY.y} r={4.2} className="body-probe" />
        {sunOn ? (
          <text x={sunXY.x} y={sunXY.y + 28} textAnchor="middle" className="orbit-body-label">
            Sun
          </text>
        ) : null}
        {earthOn ? (
          <text x={earthXY.x} y={earthXY.y + 22} textAnchor="middle" className="orbit-body-label">
            Earth
          </text>
        ) : null}
        {local ? (
          <text x={markerXY.x + 10} y={markerXY.y - 10} className="orbit-body-label">
            L4
          </text>
        ) : null}
      </g>
      <text x={m} y={22} className="orbit-plot-label mono">
        {neighborhood ? 'L4 neighborhood · rotating frame' : data.meta.model}
      </text>
      <text x={w - m} y={neighborhood ? 22 : h - 14} textAnchor="end" className="orbit-plot-label mono">
        t = {sample.t.toFixed(2)} yr
      </text>
    </svg>
  )
}
