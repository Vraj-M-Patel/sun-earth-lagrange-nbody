export type CaseKey = 'l2' | 'l4' | 'l2_kick' | 'l4_kick'

export type CaseSeries = {
  label: string
  x: number[]
  y: number[]
  max_dev: number
}

export type LagrangeData = {
  meta: {
    model: string
    units: { length: string; time: string; mass: string }
    duration_yr: number
    kick_vx: number
    metrics: Record<string, number>
    exported?: string
  }
  bodies: {
    sun: [number, number]
    earth: [number, number]
    l2: [number, number]
    l4: [number, number]
  }
  t: number[]
  cases: Record<CaseKey, CaseSeries>
}

export const CASE_KEYS: CaseKey[] = ['l2', 'l4', 'l2_kick', 'l4_kick']

export const CASE_LABELS: Record<CaseKey, string> = {
  l2: 'L2',
  l4: 'L4',
  l2_kick: 'L2 + kick',
  l4_kick: 'L4 + kick',
}

export function isLagrangeData(value: unknown): value is LagrangeData {
  if (!value || typeof value !== 'object') return false
  const v = value as LagrangeData
  if (!Array.isArray(v.t) || v.t.length < 2) return false
  if (!v.cases || typeof v.cases !== 'object') return false
  for (const key of CASE_KEYS) {
    const c = v.cases[key]
    if (!c || !Array.isArray(c.x) || !Array.isArray(c.y) || c.x.length !== v.t.length) {
      return false
    }
  }
  return Boolean(v.bodies?.sun && v.bodies?.earth)
}
