import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { sampleLagrange } from '../data/sampleLagrange'
import { interpolateCase } from '../lib/interpolate'
import { OrbitDemo } from './OrbitDemo'

describe('OrbitDemo', () => {
  it('toggles cases and exposes scrubber', async () => {
    const onCase = vi.fn()
    const onSeek = vi.fn()
    const onToggle = vi.fn()
    const sample = interpolateCase(sampleLagrange, 'l2', 0)

    render(
      <OrbitDemo
        data={sampleLagrange}
        caseKey="l2"
        onCaseChange={onCase}
        sample={sample}
        t={0}
        duration={20}
        playing={false}
        onSeek={onSeek}
        onToggle={onToggle}
      />,
    )

    expect(screen.getByRole('heading', { name: /Interactive demo/i })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'L2', selected: true })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('tab', { name: 'L4' }))
    expect(onCase).toHaveBeenCalledWith('l4')
    await userEvent.click(screen.getByRole('button', { name: /Play/i }))
    expect(onToggle).toHaveBeenCalled()
    expect(screen.getByLabelText(/Orbit time/i)).toBeInTheDocument()
  })
})
