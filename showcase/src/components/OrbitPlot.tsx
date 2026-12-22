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

/** Camera target: system view that opens as the flown trail grows. */
export function plotBounds(data: LagrangeData, caseKey: CaseKey, sample: ProbeSample): PlotBounds {
  const series = data.cases[caseKey]
  const end = Math.max(1, Math.min(sample.index + 1, series.x.length))
  const xs = series.x.slice(0, end)
  const ys = series.y.slice(0, end)
  const marker = caseKey.startsWith('l4') ? data.bodies.l4 : data.bodies.l2
  xs.push(sample.x, data.bodies.sun[0], data.bodies.earth[0], marker[0])
  ys.push(sample.y, data.bodies.sun[1], data.bodies.earth[1], marker[1])

  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  let minY = Math.min(...ys)
  let maxY = Math.max(...ys)
  const padX = (maxX - minX) * 0.18 || 0.08
  const padY = (maxY - minY) * 0.18 || 0.08
  const floor = caseKey.startsWith('l4') ? 0.62 : 0.28
  return squareBounds(minX - padX, maxX + padX, minY - padY, maxY + padY, floor)
}

function neighborhoodBounds(data: LagrangeData, caseKey: CaseKey): PlotBounds {
  const series = data.cases[caseKey]
  const xs = [...series.x, data.bodies.l4[0]]
  const ys = [...series.y, data.bodies.l4[1]]
  let minX = Math.min(...xs)
  let maxX = Math.max(...xs)
  let minY = Math.min(...ys)
  let maxY = Math.max(...ys)
  const padX = (maxX - minX) * 0.35 || 0.012
  const padY = (maxY - minY) * 0.35 || 0.012
  return squareBounds(minX - padX, maxX + padX, minY - padY, maxY + padY, 0.02)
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

export function OrbitPlot({ data, caseKey, sample }: Props) {
  const w = 640
  const h = 420
  const m = 36
  const target = plotBounds(data, caseKey, sample)
  const targetRef = useRef(target)
  targetRef.current = target
  const sampleRef = useRef(sample)
  sampleRef.current = sample
  const [view, setView] = useState(target)
  const caseRef = useRef(caseKey)

  useEffect(() => {
    if (caseRef.current !== caseKey) {
      caseRef.current = caseKey
      setView(targetRef.current)
    }
  }, [caseKey])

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
  const orbitR = Math.hypot(earthXY.x - sunXY.x, earthXY.y - sunXY.y)
  const marker = caseKey.startsWith('l4') ? data.bodies.l4 : data.bodies.l2
  const markerXY = { x: sx(marker[0]), y: sy(marker[1]) }
  const probeXY = { x: sx(sample.x), y: sy(sample.y) }
  const local = caseKey.startsWith('l4')
  const series = data.cases[caseKey]
  const trail = trailPath(series, sample, sx, sy)

  const inset = local ? neighborhoodBounds(data, caseKey) : null
  const insetBox = { x: 468, y: 34, w: 152, h: 132 }
  const insetMap = inset
    ? mapper(inset, insetBox.x + 8, insetBox.y + 16, insetBox.w - 16, insetBox.h - 24)
    : null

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
        <circle cx={sunXY.x} cy={sunXY.y} r={orbitR} className="orbit-guide" />
        <circle cx={sunXY.x} cy={sunXY.y} r={34} fill="url(#sun-glow)" />
        <circle
          cx={markerXY.x}
          cy={markerXY.y}
          r={4}
          className={local ? 'mark-l4' : 'mark-l2'}
        />
        <path d={trail} className="orbit-trail" fill="none" />
        <circle cx={sunXY.x} cy={sunXY.y} r={14} className="body-sun" />
        <circle cx={earthXY.x} cy={earthXY.y} r={7} className="body-earth" />
        <circle cx={probeXY.x} cy={probeXY.y} r={8.5} className="body-probe-ring" />
        <circle cx={probeXY.x} cy={probeXY.y} r={4.2} className="body-probe" />
        <text x={sunXY.x} y={sunXY.y + 28} textAnchor="middle" className="orbit-body-label">
          Sun
        </text>
        <text x={earthXY.x} y={earthXY.y + 22} textAnchor="middle" className="orbit-body-label">
          Earth
        </text>
        {local ? (
          <text x={markerXY.x + 10} y={markerXY.y - 10} className="orbit-body-label">
            L4
          </text>
        ) : null}
      </g>
      {inset && insetMap ? (
        <g className="orbit-inset">
          <rect
            x={insetBox.x}
            y={insetBox.y}
            width={insetBox.w}
            height={insetBox.h}
            rx="6"
            className="orbit-inset-frame"
          />
          <text x={insetBox.x + 8} y={insetBox.y + 13} className="orbit-plot-label mono">
            L4 zoom
          </text>
          <path
            d={trailPath(series, sample, insetMap.sx, insetMap.sy)}
            className="orbit-trail"
            fill="none"
          />
          <circle
            cx={insetMap.sx(data.bodies.l4[0])}
            cy={insetMap.sy(data.bodies.l4[1])}
            r={3}
            className="mark-l4"
          />
          <circle
            cx={insetMap.sx(sample.x)}
            cy={insetMap.sy(sample.y)}
            r={3.4}
            className="body-probe"
          />
        </g>
      ) : null}
      <text x={m} y={22} className="orbit-plot-label mono">
        {data.meta.model}
      </text>
      <text x={w - m} y={h - 14} textAnchor="end" className="orbit-plot-label mono">
        t = {sample.t.toFixed(2)} yr
      </text>
    </svg>
  )
}
