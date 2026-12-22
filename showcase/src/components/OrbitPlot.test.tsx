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
      metrics: { l2: 1, l4: 0.01, l2_kick: 1, l4_kick: 0.02 },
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
      l4: { label: 'L4', x: [0.5, 0.501, 0.499], y: [0.866, 0.867, 0.865], max_dev: 0.002 },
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

  it('keeps Sun, Earth, and L4 in the L4 frame', () => {
    const data = fixture()
    const bounds = plotBounds(data, 'l4_kick', interpolateCase(data, 'l4_kick', 2))
    expect(bounds.minX).toBeLessThan(data.bodies.sun[0])
    expect(bounds.maxX).toBeGreaterThan(data.bodies.earth[0])
    expect(bounds.minY).toBeLessThan(data.bodies.earth[1])
    expect(bounds.maxY).toBeGreaterThan(data.bodies.l4[1])

    const { container } = render(
      <OrbitPlot data={data} caseKey="l4" sample={interpolateCase(data, 'l4', 0)} />,
    )
    expect(container.querySelector('.body-sun')).not.toBeNull()
    expect(container.querySelector('.body-earth')).not.toBeNull()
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
