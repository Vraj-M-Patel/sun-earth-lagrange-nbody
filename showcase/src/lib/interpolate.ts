import type { CaseKey, LagrangeData } from '../data/lagrangeTypes'

export type ProbeSample = {
  t: number
  x: number
  y: number
  index: number
}

export function seriesDuration(data: LagrangeData): number {
  return data.t[data.t.length - 1] ?? 0
}

function findBracket(tArr: number[], t: number): number {
  if (t <= tArr[0]) return 0
  if (t >= tArr[tArr.length - 1]) return tArr.length - 2
  let lo = 0
  let hi = tArr.length - 1
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1
    if (tArr[mid] <= t) lo = mid
    else hi = mid
  }
  return lo
}

export function interpolateCase(data: LagrangeData, caseKey: CaseKey, t: number): ProbeSample {
  const series = data.cases[caseKey]
  const tArr = data.t
  const i = findBracket(tArr, t)
  const t0 = tArr[i]
  const t1 = tArr[i + 1]
  const alpha = t1 === t0 ? 0 : (t - t0) / (t1 - t0)
  return {
    t,
    x: series.x[i] + alpha * (series.x[i + 1] - series.x[i]),
    y: series.y[i] + alpha * (series.y[i + 1] - series.y[i]),
    index: i,
  }
}
