import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { CaseKey, LagrangeData } from '../data/lagrangeTypes'
import { interpolateCase, seriesDuration } from '../lib/interpolate'

type Options = {
  wallDurationSec?: number
}

export function useOrbitPlayback(
  data: LagrangeData | null,
  caseKey: CaseKey,
  options: Options = {},
) {
  const wallDurationSec = options.wallDurationSec ?? 10
  const duration = useMemo(() => (data ? seriesDuration(data) : 0), [data])
  const [t, setT] = useState(0)
  const [playing, setPlaying] = useState(false)
  const rafRef = useRef<number | null>(null)
  const lastWallRef = useRef<number | null>(null)

  const sample = useMemo(() => {
    if (!data) return null
    return interpolateCase(data, caseKey, t)
  }, [data, caseKey, t])

  const seek = useCallback(
    (next: number) => {
      if (!data) return
      setT(Math.min(Math.max(next, 0), duration))
    },
    [data, duration],
  )

  const play = useCallback(() => {
    setT((prev) => (duration > 0 && prev >= duration - 1e-6 ? 0 : prev))
    setPlaying(true)
  }, [duration])

  const pause = useCallback(() => setPlaying(false), [])

  const toggle = useCallback(() => {
    if (playing) {
      setPlaying(false)
      return
    }
    setT((prev) => (duration > 0 && prev >= duration - 1e-6 ? 0 : prev))
    setPlaying(true)
  }, [playing, duration])

  useEffect(() => {
    if (!playing || !data || duration <= 0) {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      lastWallRef.current = null
      return
    }

    const simPerWall = duration / wallDurationSec

    const tick = (now: number) => {
      if (lastWallRef.current == null) lastWallRef.current = now
      const dtWall = (now - lastWallRef.current) / 1000
      lastWallRef.current = now

      setT((prev) => {
        const next = prev + dtWall * simPerWall
        if (next >= duration) {
          setPlaying(false)
          return duration
        }
        return next
      })

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current != null) cancelAnimationFrame(rafRef.current)
      rafRef.current = null
      lastWallRef.current = null
    }
  }, [playing, data, duration, wallDurationSec])

  return { t, sample, playing, play, pause, seek, toggle, duration }
}
