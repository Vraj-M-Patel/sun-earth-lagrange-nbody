import { render } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import type { LagrangeData } from '../data/lagrangeTypes'
import { interpolateCase } from '../lib/interpolate'
import { OrbitPlot, plotBounds } from './OrbitPlot'

function fixture(): LagrangeData {
  const t = [0, 1, 2]
  return {
    meta: {
      model: 'circular restricted three-body model',
      units: { length: 'AU', time: 'year', mass: 'Msun' },
      duration_yr: 2,
      kick_vx: 5e-4,
      metrics: { l2: 1, l4: 7.7e-9, l2_kick: 1, l4_kick: 0.025 },
    },
    bodies: {
      sun: [0, 0],
      earth: [1, 0],
      l2: [1.01, 0],
      l4: [0.5, 0.866],
    },
    t,
    cases: {
      l2: { label: 'L2', x: [1.01, 0.2, -1.05], y: [0, 1.0, 0.1], max_dev: 2 },
      l4: {
        label: 'L4',
        x: [0.5, 0.5 + 4e-9, 0.5 - 3e-9],
        y: [0.866, 0.866 + 2e-9, 0.866 - 2e-9],
        max_dev: 7.7e-9,
      },
      l2_kick: { label: 'L2 + kick', x: [1.01, -0.2, 0.4], y: [0, -1.02, 0.9], max_dev: 2 },
      l4_kick: {
        label: 'L4 + kick',
        x: [0.5, 0.49, 0.478],
        y: [0.866, 0.872, 0.868],
        max_dev: 0.025,
      },
    },
  }
}

describe('OrbitPlot', () => {
  it('opens the L2 camera as the trail grows', () => {
    const data = fixture()
    const early = plotBounds(data, 'l2', interpolateCase(data, 'l2', 0))
    const late = plotBounds(data, 'l2', interpolateCase(data, 'l2', 2))
    expect(late.maxX - late.minX).toBeGreaterThan(early.maxX - early.minX)
  })

  it('frames L4 on the neighborhood and opens that camera as the kick trail grows', () => {
    const data = fixture()
    const hold = plotBounds(data, 'l4', interpolateCase(data, 'l4', 1))
    expect(hold.maxX - hold.minX).toBeLessThan(0.03)
    expect(hold.minX).toBeLessThan(data.bodies.l4[0])
    expect(hold.maxX).toBeGreaterThan(data.bodies.l4[0])
    expect(hold.minY).toBeLessThan(data.bodies.l4[1])
    expect(hold.maxY).toBeGreaterThan(data.bodies.l4[1])

    const early = plotBounds(data, 'l4_kick', interpolateCase(data, 'l4_kick', 0))
    const late = plotBounds(data, 'l4_kick', interpolateCase(data, 'l4_kick', 1))
    expect(late.maxX - late.minX).toBeGreaterThan(early.maxX - early.minX)
    expect(late.maxX - late.minX).toBeLessThan(0.08)
  })

  it('zooms L4 and L4 + kick out to Sun, Earth, and the probe at the end', () => {
    const data = fixture()
    for (const key of ['l4', 'l4_kick'] as const) {
      const bounds = plotBounds(data, key, interpolateCase(data, key, 2))
      expect(bounds.maxX - bounds.minX).toBeGreaterThan(1)
      expect(bounds.minX).toBeLessThan(data.bodies.sun[0])
      expect(bounds.maxX).toBeGreaterThan(data.bodies.earth[0])
      expect(bounds.minY).toBeLessThan(data.bodies.sun[1])
      expect(bounds.maxY).toBeGreaterThan(data.bodies.l4[1])

      const { container } = render(
        <OrbitPlot data={data} caseKey={key} sample={interpolateCase(data, key, 2)} />,
      )
      expect(container.querySelector('.body-sun')).not.toBeNull()
      expect(container.querySelector('.body-earth')).not.toBeNull()
      expect(container.querySelector('.body-probe')).not.toBeNull()
    }
  })

  it('uses one full plot for L4, with no zoom window', () => {
    const data = fixture()
    const l4 = render(
      <OrbitPlot data={data} caseKey="l4" sample={interpolateCase(data, 'l4', 1)} />,
    )
    expect(l4.container.querySelector('.orbit-inset')).toBeNull()
    expect(l4.container.querySelectorAll('.orbit-plot')).toHaveLength(1)
    const mark = l4.container.querySelector('.mark-l4')
    const probe = l4.container.querySelector('.body-probe')
    const holdDist = Math.hypot(
      Number(probe?.getAttribute('cx')) - Number(mark?.getAttribute('cx')),
      Number(probe?.getAttribute('cy')) - Number(mark?.getAttribute('cy')),
    )
    expect(holdDist).toBeLessThan(8)
    expect(l4.container.textContent).toMatch(/t = 1\.00 yr/)

    const start = render(
      <OrbitPlot data={data} caseKey="l4_kick" sample={interpolateCase(data, 'l4_kick', 0)} />,
    )
    const end = render(
      <OrbitPlot data={data} caseKey="l4_kick" sample={interpolateCase(data, 'l4_kick', 1)} />,
    )
    expect(start.container.querySelector('.orbit-inset')).toBeNull()
    const endMark = end.container.querySelector('.mark-l4')
    const endProbe = end.container.querySelector('.body-probe')
    const endTrail = end.container.querySelector('.orbit-trail')?.getAttribute('d') ?? ''
    const leftL4 = Math.hypot(
      Number(endProbe?.getAttribute('cx')) - Number(endMark?.getAttribute('cx')),
      Number(endProbe?.getAttribute('cy')) - Number(endMark?.getAttribute('cy')),
    )
    expect(leftL4).toBeGreaterThan(40)
    expect(endTrail.trim().split(' ').at(-1)).toBe(
      `L${Number(endProbe?.getAttribute('cx')).toFixed(2)},${Number(endProbe?.getAttribute('cy')).toFixed(2)}`,
    )

    const l2 = render(
      <OrbitPlot data={data} caseKey="l2" sample={interpolateCase(data, 'l2', 0)} />,
    )
    expect(l2.container.querySelector('.body-sun')).not.toBeNull()
    expect(l2.container.querySelector('.body-earth')).not.toBeNull()
    expect(l2.container.querySelector('.orbit-inset')).toBeNull()
  })

  it('ends the trail on the interpolated probe, including the final sample', () => {
    const data = fixture()
    const sample = interpolateCase(data, 'l2', 0.5)
    const { container } = render(<OrbitPlot data={data} caseKey="l2" sample={sample} />)
    const trail = container.querySelector('.orbit-trail')?.getAttribute('d') ?? ''
    const probe = container.querySelector('.body-probe')
    const end = trail.trim().split(' ').at(-1) ?? ''
    expect(end).toBe(`L${Number(probe?.getAttribute('cx')).toFixed(2)},${Number(probe?.getAttribute('cy')).toFixed(2)}`)

    const done = render(
      <OrbitPlot data={data} caseKey="l2" sample={interpolateCase(data, 'l2', 2)} />,
    )
    const trailEnd = done.container.querySelector('.orbit-trail')?.getAttribute('d') ?? ''
    const probeEnd = done.container.querySelector('.body-probe')
    const last = trailEnd.trim().split(' ').at(-1) ?? ''
    expect(last).toBe(
      `L${Number(probeEnd?.getAttribute('cx')).toFixed(2)},${Number(probeEnd?.getAttribute('cy')).toFixed(2)}`,
    )
  })
})
