import { describe, expect, it } from 'vitest'
import { isLagrangeData } from './lagrangeTypes'
import { sampleLagrange } from './sampleLagrange'

describe('isLagrangeData', () => {
  it('accepts sample fixture', () => {
    expect(isLagrangeData(sampleLagrange)).toBe(true)
  })

  it('rejects incomplete payloads', () => {
    expect(isLagrangeData(null)).toBe(false)
    expect(isLagrangeData({ t: [0, 1], cases: {} })).toBe(false)
  })
})
