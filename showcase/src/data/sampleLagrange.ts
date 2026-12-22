import type { LagrangeData } from './lagrangeTypes'

/** Tiny offline fixture for tests when fetch is mocked. */
export const sampleLagrange: LagrangeData = {
  meta: {
    model: 'circular restricted three-body model',
    units: { length: 'AU', time: 'year', mass: 'Msun' },
    duration_yr: 20,
    kick_vx: 5e-4,
    metrics: {
      l2: 2.093700,
      l4: 7.711698e-9,
      l2_kick: 2.093722,
      l4_kick: 2.468260e-2,
    },
  },
  bodies: {
    sun: [-3.003e-6, 0],
    earth: [0.999997, 0],
    l2: [1.01003357, 0],
    l4: [0.499997, 0.8660254],
  },
  t: [0, 10, 20],
  cases: {
    l2: { label: 'L2', x: [1.01, 1.2, 2.5], y: [0, 0.1, -0.4], max_dev: 2.093700 },
    l4: {
      label: 'L4',
      x: [0.5, 0.5001, 0.4999],
      y: [0.866, 0.8661, 0.8659],
      max_dev: 7.711698e-9,
    },
    l2_kick: { label: 'L2 + kick', x: [1.01, 1.4, 2.4], y: [0, -0.2, 0.3], max_dev: 2.093722 },
    l4_kick: {
      label: 'L4 + kick',
      x: [0.5, 0.51, 0.49],
      y: [0.866, 0.87, 0.86],
      max_dev: 2.468260e-2,
    },
  },
}
