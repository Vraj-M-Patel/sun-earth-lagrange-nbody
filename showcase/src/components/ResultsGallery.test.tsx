import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { ResultsGallery } from './ResultsGallery'

describe('ResultsGallery', () => {
  it('shows four real figure captions with metrics', () => {
    render(<ResultsGallery />)
    expect(screen.getByRole('heading', { name: /Results/i })).toBeInTheDocument()
    expect(screen.getByText(/L2 — unstable/i)).toBeInTheDocument()
    expect(screen.getByText(/L4 — stays/i)).toBeInTheDocument()
    expect(screen.getByText(/L2 \+ vx kick/i)).toBeInTheDocument()
    expect(screen.getByText(/L4 \+ same kick/i)).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(4)
  })

  it('opens lightbox and closes via Close button', async () => {
    render(<ResultsGallery />)
    await userEvent.click(screen.getAllByRole('button')[0])
    expect(screen.getByRole('dialog', { name: /Enlarged figure/i })).toBeInTheDocument()
    await userEvent.click(screen.getByRole('button', { name: /Close/i }))
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
