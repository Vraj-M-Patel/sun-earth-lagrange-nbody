import { describe, expect, it } from 'vitest'
import { sampleLagrange } from '../data/sampleLagrange'
import { interpolateCase, seriesDuration } from './interpolate'

describe('interpolateCase', () => {
  it('returns endpoints and midpoints', () => {
    expect(seriesDuration(sampleLagrange)).toBe(20)
    const a = interpolateCase(sampleLagrange, 'l2', 0)
    expect(a.x).toBeCloseTo(1.01)
    const b = interpolateCase(sampleLagrange, 'l2', 10)
    expect(b.x).toBeCloseTo(1.2)
    const c = interpolateCase(sampleLagrange, 'l2', 5)
    expect(c.x).toBeCloseTo(1.105)
  })
})
