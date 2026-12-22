import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { Hero } from './Hero'

describe('Hero', () => {
  it('shows brand, headline, and CTAs', async () => {
    const onPlay = vi.fn()
    render(<Hero onPlayOrbits={onPlay} />)
    expect(screen.getByText(/Computational physics/i)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /L2 leaves\. L4 stays\./i })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /GitHub/i })).toHaveAttribute(
      'href',
      'https://github.com/Vraj-M-Patel/sun-earth-lagrange-nbody',
    )
    expect(screen.queryByRole('link', { name: /Report/i })).toBeNull()
    await userEvent.click(screen.getAllByRole('button', { name: /Play orbits/i })[0])
    expect(onPlay).toHaveBeenCalled()
  })
})
